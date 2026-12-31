// =============================================================================
// API — Camada de rede e cache.
// Fetch com retry/backoff, cache de reserva em localStorage, e o fetchLeagueData
// que combina /rosters + /users do Sleeper em objetos normalizados.
// Depende de: js/config.js, js/sanitize.js
// =============================================================================

// --- UTILITY ---

/**
 * Aguarda um tempo em milissegundos
 * @param {number} ms - Tempo em milissegundos
 * @returns {Promise}
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch com retry e exponential backoff
 * Retenta em caso de falha de rede, tempo esgotado (FETCH_TIMEOUT_MS), 429
 * (rate limit) ou 5xx
 * @param {string} url - URL para fetch
 * @param {number} maxRetries - Número máximo de tentativas
 * @returns {Promise<Response>}
 */
async function fetchWithRetry(url, maxRetries = MAX_RETRIES) {
    let lastError;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            // tempo limite: Sleeper travado não deixa a tela em "carregando" para sempre
            const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS) : null;
            let response;
            try {
                response = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
            } finally {
                if (timer) clearTimeout(timer);
            }

            // Rate limit (429) ou falha do servidor (5xx): aguarda e tenta de novo
            if ((response.status === 429 || response.status >= 500) && attempt < maxRetries - 1) {
                const waitTime = RETRY_BASE_MS * Math.pow(2, attempt);
                console.warn(`Sleeper respondeu ${response.status}. Retry ${attempt + 1}/${maxRetries} em ${waitTime}ms`);
                await sleep(waitTime);
                continue;
            }

            // Retorna resposta (mesmo se erro HTTP, para tratamento específico)
            return response;

        } catch (error) {
            lastError = error;

            // Erro de rede - tenta novamente com backoff
            if (attempt < maxRetries - 1) {
                const waitTime = RETRY_BASE_MS * Math.pow(2, attempt);
                console.warn(`Erro de rede. Retry ${attempt + 1}/${maxRetries} em ${waitTime}ms`);
                await sleep(waitTime);
            }
        }
    }

    // Todas tentativas falharam
    throw lastError || new Error('Falha após múltiplas tentativas');
}

// --- CACHE ---

function getCacheKey(season) {
    return `${CACHE_KEY}_${season}`;
}

function saveToCache(season, data) {
    const cacheData = {
        timestamp: Date.now(),
        data: data
    };
    try {
        localStorage.setItem(getCacheKey(season), JSON.stringify(cacheData));
    } catch (e) {
        console.warn('Falha ao salvar cache:', e);
    }
}

function getFromCache(season) {
    try {
        const cached = localStorage.getItem(getCacheKey(season));
        if (!cached) return null;

        // Reserva para quando o Sleeper falha: vale qualquer idade (a pílula
        // de status mostra "Dados em cache" e há quanto tempo)
        const { timestamp, data } = JSON.parse(cached);
        return { data, age: Date.now() - timestamp };
    } catch (e) {
        console.warn('Falha ao ler cache:', e);
        return null;
    }
}

/**
 * Remove caches de temporadas antigas que não existem mais na configuração
 * Previne acúmulo indefinido no localStorage
 */
function cleanOldCache() {
    try {
        const validSeasons = Object.keys(KHC_CONFIG);
        const validKeys = validSeasons.map(s => getCacheKey(s));
        // placares e confrontos de semanas encerradas: só das ligas configuradas
        const validIds = new Set(validSeasons.flatMap(s => KHC_CONFIG[s].leagues.map(l => l.id)));
        const weekKey = /^khc_(?:wk|pairs)_(\d+)_\d+$/;

        // Encontra e remove chaves de cache obsoletas
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key) continue;
            if (key.startsWith(CACHE_KEY) && !validKeys.includes(key)) keysToRemove.push(key);
            const m = key.match(weekKey);
            if (m && !validIds.has(m[1])) keysToRemove.push(key);
        }

        keysToRemove.forEach(key => {
            localStorage.removeItem(key);
            console.info(`Cache obsoleto removido: ${key}`);
        });

        if (keysToRemove.length > 0) {
            console.info(`Limpeza de cache: ${keysToRemove.length} entrada(s) removida(s)`);
        }
    } catch (e) {
        console.warn('Falha ao limpar cache antigo:', e);
    }
}

function formatTimeAgo(ms) {
    const minutes = Math.floor(ms / 60000);
    if (minutes < 1) return 'agora';
    if (minutes < 60) return `há ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `há ${hours} h`;
    return `há ${Math.floor(hours / 24)} d`;
}

function getErrorMessage(status) {
    const messages = {
        400: 'Requisição inválida. Verifique os IDs das ligas.',
        404: 'Liga não encontrada. O ID pode estar incorreto.',
        429: 'Muitas requisições. Aguarde alguns segundos e tente novamente.',
        500: 'Erro no servidor do Sleeper. Tente novamente em instantes.',
        503: 'Sleeper em manutenção. Tente novamente mais tarde.'
    };
    return messages[status] || `Erro desconhecido (${status})`;
}

// --- SLEEPER FETCHERS ---

/**
 * Estado atual da NFL na Sleeper (temporada, tipo e semana em exibição).
 * Falha silenciosa: retorna null e a UI simplesmente omite a semana.
 * @returns {Promise<{season: string, season_type: string, display_week: number}|null>}
 */
async function fetchNflState() {
    try {
        const res = await fetchWithRetry('https://api.sleeper.app/v1/state/nfl');
        if (!res.ok) return null;
        const state = await res.json();
        return state && typeof state === 'object' ? state : null;
    } catch (e) {
        console.warn('Falha ao buscar estado da NFL:', e);
        return null;
    }
}

/**
 * Configuração da liga que a aba Rodada usa: semana atual / última
 * pontuada (settings.leg / last_scored_leg) e playoffs.
 * @param {string} leagueId
 * @returns {Promise<{leg: number, lastScored: number, playoffStart: number, playoffTeams: number}>}
 */
async function fetchLeagueSettings(leagueId) {
    const res = await fetchWithRetry(`https://api.sleeper.app/v1/league/${leagueId}`);
    if (!res.ok) throw new Error(getErrorMessage(res.status));
    const league = await res.json();
    const st = (league && league.settings) || {};
    const int = (v, max, dflt) => Math.round(sanitizeNumber(v, 0, max, dflt));
    return {
        leg: int(st.leg, 30, 0),
        lastScored: int(st.last_scored_leg, 30, 0),
        playoffStart: int(st.playoff_week_start, 30, REGULAR_SEASON_WEEKS + 1) || REGULAR_SEASON_WEEKS + 1,
        playoffTeams: int(st.playoff_teams, 32, 0),
        lastChopped: int(st.last_chopped_leg, 30, 0)   // guilhotina
    };
}

/**
 * Confrontos de uma semana numa liga + chaveamento dos vencedores (para
 * rotular Final, 3º lugar…). Sem cache local: o placar muda na rodada.
 *
 * @param {string} leagueId
 * @param {number} week
 * @returns {Promise<{week: number, fetchedAt: number,
 *   matchups: Array<{rosterId: number, matchupId: (number|null), points: number}>,
 *   bracket: Array<{r: number, t1: number, t2: number, p: (number|null)}>}>}
 */
async function fetchRoundData(leagueId, week) {
    const base = `https://api.sleeper.app/v1/league/${leagueId}`;
    const [matchRes, bracketRes] = await Promise.all([
        fetchWithRetry(`${base}/matchups/${week}`),
        // chaveamento é opcional (só rotula os jogos de playoff)
        fetchWithRetry(`${base}/winners_bracket`).catch(() => null)
    ]);
    if (!matchRes.ok) throw new Error(getErrorMessage(matchRes.status));

    const raw = await matchRes.json();
    const bracketRaw = bracketRes && bracketRes.ok ? await bracketRes.json().catch(() => []) : [];

    return {
        week,
        fetchedAt: Date.now(),
        matchups: (Array.isArray(raw) ? raw : [])
            .filter(m => m && Number.isInteger(m.roster_id))
            .map(m => ({
                rosterId: m.roster_id,
                matchupId: Number.isInteger(m.matchup_id) ? m.matchup_id : null,
                points: sanitizeNumber(m.points, 0, VALIDATION.MAX_POINTS, 0)
            })),
        bracket: (Array.isArray(bracketRaw) ? bracketRaw : [])
            .filter(g => g && Number.isInteger(g.r) && Number.isInteger(g.t1) && Number.isInteger(g.t2))
            .map(g => ({ r: g.r, t1: g.t1, t2: g.t2, p: Number.isInteger(g.p) ? g.p : null }))
    };
}

/**
 * Pontos de cada time numa semana já encerrada (Power Ranking). Semana
 * encerrada não muda: fica guardada no aparelho (localStorage) para não
 * baixar de novo.
 * @param {string} leagueId
 * @param {number} week
 * @param {{live?: boolean}} [opts] live: semana em andamento (sem cache)
 * @returns {Promise<Object<number, number>>} rosterId → pontos
 */
async function fetchWeekScores(leagueId, week, opts = {}) {
    const key = `khc_wk_${leagueId}_${week}`;
    let stale = null;
    if (!opts.live) {
        try {
            const hit = JSON.parse(localStorage.getItem(key) || 'null');
            // Só vale guardado depois do prazo de correções de estatística;
            // antes disso (ou formato antigo, sem data), busca de novo.
            if (hit && hit.at && hit.p) {
                if (hit.at >= weekSettledAt(week)) return hit.p;
                stale = hit.p;
            }
        } catch (e) { /* sem storage: segue para a rede */ }
    }

    let res;
    try {
        res = await fetchWithRetry(`https://api.sleeper.app/v1/league/${leagueId}/matchups/${week}`);
    } catch (e) {
        if (stale) return stale;   // sem rede: o que já estava guardado
        throw e;
    }
    if (!res.ok) {
        if (stale) return stale;
        throw new Error(getErrorMessage(res.status));
    }
    const raw = await res.json();
    const out = {};
    (Array.isArray(raw) ? raw : []).forEach(m => {
        if (m && Number.isInteger(m.roster_id)) out[m.roster_id] = sanitizeNumber(m.points, 0, VALIDATION.MAX_POINTS, 0);
    });
    if (!opts.live) {
        try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), p: out })); } catch (e) { /* cheio ou bloqueado */ }
    }
    return out;
}

/**
 * A partir de quando os placares de uma semana já não mudam: segunda-feira
 * do Monday Night + STAT_FIX_DAYS (o Sleeper aplica correções de estatística
 * nos dias seguintes). Sem o calendário da NFL, nunca (sempre revalida).
 * @param {number} week
 * @returns {number} timestamp (ms)
 */
function weekSettledAt(week) {
    const start = appState.nflState && Date.parse(appState.nflState.season_start_date);
    if (!start) return Infinity;
    // season_start_date = quarta da semana 1; a segunda do MNF é 5 dias depois
    return start + ((week - 1) * 7 + 5 + STAT_FIX_DAYS) * 86400000;
}

/**
 * Confrontos (pares de roster_id) de uma semana. O calendário não muda
 * durante a temporada: fica guardado no aparelho.
 * @param {string} leagueId
 * @param {number} week
 * @returns {Promise<Array<[number, number]>>}
 */
async function fetchWeekPairs(leagueId, week) {
    const key = `khc_pairs_${leagueId}_${week}`;
    try {
        const hit = localStorage.getItem(key);
        if (hit) return JSON.parse(hit);
    } catch (e) { /* sem storage */ }

    const res = await fetchWithRetry(`https://api.sleeper.app/v1/league/${leagueId}/matchups/${week}`);
    if (!res.ok) throw new Error(getErrorMessage(res.status));
    const raw = await res.json();
    const groups = {};
    (Array.isArray(raw) ? raw : []).forEach(m => {
        if (m && Number.isInteger(m.roster_id) && Number.isInteger(m.matchup_id)) {
            (groups[m.matchup_id] = groups[m.matchup_id] || []).push(m.roster_id);
        }
    });
    const pairs = Object.values(groups).filter(g => g.length === 2);
    if (pairs.length) {
        try { localStorage.setItem(key, JSON.stringify(pairs)); } catch (e) { /* cheio ou bloqueado */ }
    }
    return pairs;
}

/**
 * Logo que o usuário escolheu para o time nesta liga (metadata.avatar).
 * @param {Object} user  item de /league/<id>/users
 * @returns {string|null}
 */
function leagueAvatarOf(user) {
    const url = user && user.metadata && user.metadata.avatar;
    return typeof url === 'string' && VALIDATION.LEAGUE_AVATAR_PATTERN.test(url) ? url : null;
}

/**
 * Chaveamento de uma liga que o Sleeper já encerrou (status "complete"), ou
 * null (em andamento, Guilhotina ou falha: não impede a liga de carregar).
 * @param {Object} leagueInfo
 * @returns {Promise<Array<Object>|null>}
 */
async function fetchClosedBracket(leagueInfo) {
    if (isGuillotine(leagueInfo.tier)) return null;
    try {
        const url = `https://api.sleeper.app/v1/league/${leagueInfo.id}`;
        const res = await fetchWithRetry(url);
        const league = res.ok ? await res.json() : null;
        if (!league || league.status !== 'complete') return null;
        const br = await fetchWithRetry(`${url}/winners_bracket`);
        const games = br.ok ? await br.json() : null;
        return Array.isArray(games) ? games : null;
    } catch (e) {
        return null;
    }
}

async function fetchLeagueData(leagueInfo) {
    const baseUrl = 'https://api.sleeper.app/v1/league';

    const [rostersRes, usersRes, closedBracket] = await Promise.all([
        fetchWithRetry(`${baseUrl}/${leagueInfo.id}/rosters`),
        fetchWithRetry(`${baseUrl}/${leagueInfo.id}/users`),
        fetchClosedBracket(leagueInfo)
    ]);

    // Trata erros HTTP específicos
    if (!rostersRes.ok) {
        appState.lastError = rostersRes.status;
        throw new Error(getErrorMessage(rostersRes.status));
    }

    if (!usersRes.ok) {
        appState.lastError = usersRes.status;
        throw new Error(getErrorMessage(usersRes.status));
    }

    const rosters = await rostersRes.json();
    const users = await usersRes.json();

    // Valida estrutura básica da resposta
    if (!Array.isArray(rosters)) {
        throw new Error('Resposta inválida da API (rosters)');
    }

    // Constrói mapa de usuários com validação
    const userMap = {};
    if (Array.isArray(users)) {
        users.forEach(u => {
            if (isValidUser(u)) {
                userMap[u.user_id] = u;
            }
        });
    }

    // Processa rosters com validação e sanitização completa
    const enrichedRosters = rosters
        .filter(isValidRoster)
        .map(r => {
            const user = userMap[r.owner_id] || {};
            const settings = r.settings || {};

            // Calcula pontos com validação
            const fpts = sanitizeNumber(settings.fpts, 0, VALIDATION.MAX_POINTS, 0);
            const fptsDecimal = sanitizeNumber(settings.fpts_decimal, 0, 99, 0);
            const points = fpts + (fptsDecimal / 100);
            const pa = sanitizeNumber(settings.fpts_against, 0, VALIDATION.MAX_POINTS, 0);
            const paDecimal = sanitizeNumber(settings.fpts_against_decimal, 0, 99, 0);
            const pointsAgainst = pa + (paDecimal / 100);

            // Extrai e sanitiza nome do time
            const rawTeamName = user.metadata?.team_name || user.display_name || 'Time Sem Nome';
            const teamName = sanitizeString(rawTeamName, VALIDATION.MAX_TEAM_NAME_LENGTH, 'Time Sem Nome');

            // Extrai e sanitiza nome do owner
            const rawOwnerName = user.display_name || 'Desconhecido';
            const ownerName = sanitizeString(rawOwnerName, VALIDATION.MAX_OWNER_NAME_LENGTH, 'Desconhecido');

            const teamObj = {
                teamId: r.roster_id,
                leagueName: sanitizeString(leagueInfo.name, VALIDATION.MAX_LEAGUE_NAME_LENGTH, 'Liga'),
                leagueTier: sanitizeTier(leagueInfo.tier),
                teamName: teamName,
                ownerName: ownerName,
                // id permanente do Sleeper (o nome de exibição pode mudar)
                ownerId: /^\d+$/.test(String(r.owner_id || '')) ? String(r.owner_id) : null,
                // logo do time nesta liga; sem ele, a foto da conta
                avatar: leagueAvatarOf(user) || user.avatar || null,
                wins: sanitizeNumber(settings.wins, 0, VALIDATION.MAX_WINS, 0),
                losses: sanitizeNumber(settings.losses, 0, VALIDATION.MAX_LOSSES, 0),
                ties: sanitizeNumber(settings.ties, 0, VALIDATION.MAX_WINS, 0),
                fpts: sanitizeNumber(points, 0, VALIDATION.MAX_POINTS, 0),
                fptsAgainst: sanitizeNumber(pointsAgainst, 0, VALIDATION.MAX_POINTS, 0),
                // guilhotina: time cortado fica com o elenco vazio
                rosterSize: Array.isArray(r.players) ? r.players.length : 0,
                // guilhotina: rodada do corte (0 = vivo)
                eliminated: Math.round(sanitizeNumber(settings.eliminated, 0, 30, 0))
            };

            return teamObj;
        });

    enrichedRosters.sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.fpts - a.fpts;
    });

    return {
        info: {
            ...leagueInfo,
            name: sanitizeString(leagueInfo.name, VALIDATION.MAX_LEAGUE_NAME_LENGTH, 'Liga'),
            tier: sanitizeTier(leagueInfo.tier)
        },
        teams: enrichedRosters,
        // liga encerrada no Sleeper: rosterIds do campeão ao último (senão null)
        finalOrder: closedBracket ? finalOrderOf(enrichedRosters.map(t => t.teamId), closedBracket) : null
    };
}
