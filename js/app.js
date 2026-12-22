// =============================================================================
// APP — Bootstrap, roteamento por hash e render.
//
// URL (compartilhável):  #/<aba>/<ano>[/<série>[/<semana>]]   ·   #/jogador/<usuario>
//   abas: ligas · rodada · top · power · lendas · temporadas · regras
//   série (Ligas e Rodada): elite · a · b · c · d …   ·   semana (só Rodada)
//
// Fluxo: hash → appState → loadData() (se mudou a temporada) → render().
// Cada aba tem um render*() que devolve HTML para #view.
// Carregado por último. Depende de: TODOS os outros módulos.
// =============================================================================

const TABS = [
    // Página principal (abre primeiro; volta-se a ela pelo logo do topo, sem item no menu)
    { id: 'hub',        label: 'Início',      short: 'Início', title: 'Início',        icon: 'home',     render: () => renderHub(),           needsData: true, hidden: true },
    { id: 'ligas',      label: 'Ligas',       short: 'Ligas',  title: 'Classificação', icon: 'trophy',   render: () => renderLigas(),         needsData: true },
    // Rodada: visão dentro de Ligas (Tabela · Chances · Rodada · Playoffs); a rota segue valendo
    { id: 'rodada',     label: 'Rodada',      short: 'Rodada', title: 'Classificação', icon: 'swords',   render: () => renderRodada(),        needsData: true, hidden: true },
    { id: 'top',        label: 'Top Scorers', short: 'Top',    title: 'Top Scorers',   icon: 'chart',    render: () => renderTopScorers(),    needsData: true },
    { id: 'power',      label: 'Power',       short: 'Power',  title: 'Power Ranking', icon: 'zap',      render: () => renderPowerRankings(), needsData: true },
    { id: 'lendas',     label: 'Lendas',      short: 'Lendas', title: 'Lendas KHC',    icon: 'crown',    render: () => renderLegends() },
    { id: 'temporadas', label: 'Temporadas',  short: 'Anos',   title: 'Temporadas',    icon: 'calendar', render: () => renderSeasons() },
    { id: 'regras',     label: 'Regras',      short: 'Regras', title: 'Regras',        icon: 'bookOpen', render: () => renderRules(), mobileInHeader: true },
    // Também na KHC (fora do menu): atalho no topo, Regras e o cartão da entressafra
    { id: 'premier',    label: 'Premier League', short: 'Premier', title: 'Também na KHC', icon: 'trophy', render: () => renderAlso('premier'), hidden: true, also: true },
    // Champions KHC: a Copa no formato Champions (aberta pela página Início)
    { id: 'guilhotina', label: 'Guilhotina',     short: 'Guilhotina', title: 'Também na KHC', icon: 'trophy', render: () => renderGuillotinePage(), hidden: true, also: true, needsData: true },
    { id: 'nba',        label: 'NBA',            short: 'NBA',     title: 'Também na KHC', icon: 'trophy', render: () => renderAlso('nba'),     hidden: true, also: true },
];
const NAV_TABS = TABS.filter(t => !t.hidden);
const TAB_BY_ID = Object.fromEntries(TABS.map(t => [t.id, t]));

// -----------------------------------------------------------------------------
// Roteamento
// -----------------------------------------------------------------------------

/**
 * Monta o hash de uma view.
 * @param {string} tab
 * @param {string} season
 * @param {string} [tier] abas Ligas e Rodada
 * @param {number|null} [week] só aba Rodada
 * @returns {string}
 */
function hashFor(tab, season, tier, week) {
    if (tab === 'regras') return '#/regras';
    if (TAB_BY_ID[tab] && TAB_BY_ID[tab].also) {
        if (appState.tab !== tab || appState.alsoView !== 'rodada') return `#/${tab}`;
        return `#/${tab}/rodada${appState.alsoWeek ? '/' + appState.alsoWeek : ''}`;
    }
    let h = `#/${tab}/${season}`;
    if ((tab === 'ligas' || tab === 'rodada') && tier && SERIES_META[tier]) {
        h += '/' + SERIES_META[tier].league;
        if (tab === 'rodada' && week) h += '/' + week;
    }
    return h;
}

/**
 * Lê o hash atual.
 * @returns {{tab: string, season: (string|null), tier: (string|null), week: (number|null), player: (string|null)}}
 */
function parseHash() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'jogador' && parts[1]) {
        let player = null;
        try { player = decodeURIComponent(parts.slice(1).join('/')); } catch (e) { player = null; }
        return { tab: null, season: null, tier: null, week: null, player };
    }
    // Link antigo da Champions (#/copa-champions) → aba Champions em Ligas
    if (parts[0] === 'copa-champions') {
        const y = Object.keys(KHC_CONFIG).sort().reverse().find(k => KHC_CONFIG[k].copa);
        return { tab: 'ligas', season: y || null, tier: 'copa', week: null, player: null };
    }
    const tab = TAB_BY_ID[parts[0]] ? parts[0] : null;
    // Link antigo da Guilhotina dentro de Ligas (#/ligas/2026/g) → #/guilhotina
    if (tab === 'ligas' && isGuillotine(Object.keys(SERIES_META).find(t => SERIES_META[t].league === (parts[2] || '').toLowerCase()))) {
        return { tab: 'guilhotina', season: null, tier: null, week: null, player: null, alsoView: 'tabela' };
    }
    // Também na KHC: #/nba/rodada/<semana>
    if (tab && TAB_BY_ID[tab].also) {
        const aw = parseInt(parts[2], 10);
        return { tab, season: null, tier: null, week: aw >= 1 && aw <= 30 ? aw : null, player: null, alsoView: parts[1] === 'rodada' ? 'rodada' : 'tabela' };
    }
    const season = KHC_CONFIG[parts[1]] ? parts[1] : null;
    const tier = Object.keys(SERIES_META).find(t => SERIES_META[t].league === (parts[2] || '').toLowerCase()) || null;
    const w = parseInt(parts[3], 10);
    const week = w >= 1 && w <= 30 ? w : null;
    return { tab, season, tier, week, player: null };
}

/** Atualiza a URL para refletir o estado atual (sem criar histórico). */
function syncHash() {
    if (isPlayerDrawerOpen()) return;
    // Com a landing aberta a URL fica como chegou (raiz ou #/inicio); ela
    // chama syncHash() de novo ao sair (js/landing.js).
    if (document.documentElement.classList.contains('is-landing')) return;
    const h = hashFor(appState.tab, appState.season, appState.series, appState.matchWeek);
    if (location.hash !== h) history.replaceState(null, '', h);
}

/**
 * Aplica o hash ao estado. Recarrega dados se a temporada mudou.
 * @param {{initial?: boolean}} [opts]
 */
function applyHash(opts = {}) {
    const route = parseHash();

    if (route.player) {
        if (opts.initial) {
            // Perfil aberto direto pelo link: abre depois que os dados chegarem.
            appState.pendingPlayer = route.player;
        } else {
            openPlayerDrawer(route.player, { fromHash: true });
        }
        return;
    }

    // Voltar do navegador com o perfil aberto: só fecha, a tela por baixo é a mesma
    if (isPlayerDrawerOpen() && closePlayerDrawer({ keepUrl: true })) return;

    const prevSeason = appState.season;
    const prevTab = appState.tab;
    if (route.tab) appState.tab = route.tab;
    if (route.season) appState.season = route.season;
    if (route.tier) appState.series = route.tier;
    if (route.tab === 'rodada') appState.matchWeek = route.week;
    if (route.alsoView) {
        appState.alsoView = route.alsoView;
        appState.alsoWeek = route.week;
    }
    // Guilhotina: sempre a da temporada mais recente que tem uma
    if (appState.tab === 'guilhotina') {
        const y = Object.keys(KHC_CONFIG).sort().reverse().find(k => KHC_CONFIG[k].leagues.some(l => isGuillotine(l.tier)));
        if (y) appState.season = y;
    }

    if (prevTab !== appState.tab) window.scrollTo(0, 0);

    if (opts.initial) return;
    if (prevSeason !== appState.season) {
        loadData();
    } else {
        render();
    }
}

// -----------------------------------------------------------------------------
// Render
// -----------------------------------------------------------------------------

/** Abas (topo e inferior), seletor de temporada, título e status. */
function renderShell() {
    const link = (t, label) => {
        const current = t.id === appState.tab || (t.id === 'ligas' && appState.tab === 'rodada');
        return `<a href="${hashFor(t.id, appState.season, appState.series)}"${current ? ' aria-current="page"' : ''}>
            <span data-icon="${t.icon}" data-size="20"></span><span>${label}</span></a>`;
    };
    document.getElementById(DOM_IDS.TOP_TABS).innerHTML = NAV_TABS.map(t => link(t, t.label)).join('');
    document.getElementById(DOM_IDS.BOTTOM_NAV).innerHTML = NAV_TABS.filter(t => !t.mobileInHeader).map(t => link(t, t.short)).join('');

    const rulesLink = document.getElementById('rulesLink');
    if (rulesLink) {
        if (appState.tab === 'regras') rulesLink.setAttribute('aria-current', 'page');
        else rulesLink.removeAttribute('aria-current');
    }

    const years = Object.keys(KHC_CONFIG).sort();
    // Dropdown nativo: no celular abre o seletor do sistema; cabe quantos anos vierem
    const live = !isSeasonFinalized(appState.season);
    document.getElementById(DOM_IDS.SEASON_SELECT).innerHTML = `<span class="sr-only">Temporada</span>
        ${live ? '<i class="dot" aria-hidden="true"></i>' : ''}
        <select data-season-select${live ? ' class="is-live"' : ''}>${years.map(y =>
            `<option value="${y}"${y === appState.season ? ' selected' : ''}>${y}</option>`).join('')}</select>`;

    const tab = TAB_BY_ID[appState.tab];
    const isAlso = !!tab.also;
    document.getElementById(DOM_IDS.EYEBROW).textContent =
        appState.tab === 'regras' ? 'Como funciona'
        : appState.tab === 'premier' ? `Fantasy de futebol · ${PREMIER_LEAGUE.season}`
        : appState.tab === 'nba' ? `Fantasy de basquete · ${NBA_LEAGUE.season}`
        : appState.tab === 'guilhotina' ? `Liga avulsa · ${appState.season}`
        : `Temporada ${appState.season}`;
    // Também na KHC: seletor de temporada e pílula da NFL não se aplicam
    document.getElementById(DOM_IDS.SEASON_SELECT).hidden = isAlso;
    document.getElementById(DOM_IDS.STATUS).hidden = isAlso;
    const alsoLink = document.getElementById('alsoLink');
    if (isAlso) alsoLink.setAttribute('aria-current', 'page');
    else alsoLink.removeAttribute('aria-current');
    document.getElementById(DOM_IDS.TITLE).textContent = tab.title;
    document.title = `${tab.title} · Ultimate League KHC`;

    renderStatus();
    renderIcons(document.querySelector('.site-header'));
    renderIcons(document.getElementById(DOM_IDS.BOTTOM_NAV));
}

/** "há 3 min" desde a última carga. */
function agoText() {
    return appState.lastUpdated ? formatTimeAgo(Date.now() - appState.lastUpdated) : '';
}

/** Pílula de status: semana / encerrada / cache / erro / carregando. */
function renderStatus() {
    const el = document.getElementById(DOM_IDS.STATUS);
    const finalized = isSeasonFinalized();
    // aria-live="off": o relógio muda sozinho e não deve ser anunciado
    const ago = `<small class="status__ago" aria-live="off">${agoText()}</small>`;
    const refresh = `<button type="button" data-action="reload" aria-label="Atualizar dados">${IconRegistry.refresh({ size: 16 })}</button>`;

    let cls = 'status';
    let html;
    if (appState.loadState === 'loading') {
        cls += ' is-loading';
        html = '<i class="dot"></i><b>Carregando…</b>';
    } else if (appState.loadState === 'error') {
        cls += ' is-error';
        html = `<i class="dot"></i><b>Sem conexão com o Sleeper</b>${refresh}`;
    } else if (finalized) {
        cls += ' is-final';
        html = '<i class="dot"></i><b>Temporada encerrada</b>';
    } else if (isSeasonOver()) {
        // acabou no campo, falta gravar o histórico (derive-season.mjs)
        cls += ' is-final';
        html = `<i class="dot"></i><b>Temporada encerrada</b>${ago}${refresh}`;
    } else if (appState.isFromCache) {
        cls += ' is-stale';
        html = `<i class="dot"></i><b>Dados em cache</b>${ago}${refresh}`;
    } else {
        html = `<i class="dot"></i><b>${escapeHtml(weekLabel() || 'Temporada em andamento')}</b>${ago}${refresh}`;
    }
    el.className = cls;
    el.innerHTML = html;
}

/** Skeleton no formato da tabela (enquanto carrega). */
function skeletonHTML() {
    const row = '<div class="skeleton-row"><span class="skeleton sk-pos"></span><span class="skeleton sk-avatar"></span><span class="sk-text"><span class="skeleton sk-line"></span><span class="skeleton sk-line sk-line--short"></span></span><span class="skeleton sk-num"></span></div>';
    return `<div class="card" aria-busy="true" aria-label="Carregando">${row.repeat(8)}</div>`;
}

/**
 * Seletor que reencontra um elemento depois de redesenhar a tela (id, data-*
 * ou href), ou null.
 * @param {Element} el
 * @returns {string|null}
 */
function refindSelector(el) {
    if (el.id) return `#${CSS.escape(el.id)}`;
    const attrs = [...el.attributes].filter(a => a.name === 'href' || a.name.startsWith('data-'));
    return attrs.length ? el.tagName.toLowerCase() + attrs.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : null;
}

/**
 * Guarda o que a pessoa estava fazendo na tela (texto da busca e foco), que
 * o innerHTML apagaria quando um dado chega depois.
 * @param {Element} view
 * @returns {function(): void} devolve tudo depois do redesenho
 */
function keepUserState(view) {
    const search = view.querySelector('#playerSearch');
    const query = search ? search.value : '';
    const active = document.activeElement;
    const focus = active && view.contains(active) ? refindSelector(active) : null;
    const sel = active === search && search ? [search.selectionStart, search.selectionEnd] : null;
    return () => {
        const input = view.querySelector('#playerSearch');
        if (input && query) {
            input.value = query;
            updatePlayerSearch(query);
        }
        const el = focus && view.querySelector(focus);
        if (!el) return;
        el.focus({ preventScroll: true });
        if (sel && el === input) input.setSelectionRange(sel[0], sel[1]);
    };
}

/** Conteúdo da aba atual. */
function renderView() {
    const view = document.getElementById(DOM_IDS.VIEW);
    const tab = TAB_BY_ID[appState.tab];
    let html;

    if (tab.needsData && appState.loadState === 'loading') {
        html = skeletonHTML();
    } else if (tab.needsData && appState.loadState === 'error') {
        const msg = appState.lastError ? getErrorMessage(appState.lastError) : 'Verifique sua conexão e tente de novo.';
        html = stateHTML({
            icon: 'alert',
            title: 'Não deu pra falar com o Sleeper',
            text: msg,
            action: '<button type="button" class="btn" data-action="reload">Tentar de novo</button>'
        });
    } else {
        html = tab.render();
    }

    const restore = keepUserState(view);
    view.innerHTML = html;
    renderIcons(view);
    restore();

    if (appState.tab === 'hub') hubStartTimer();

    // Mantém a série selecionada visível na barra de séries (rola no celular).
    const active = view.querySelector('.series-tabs [aria-current="page"]');
    if (active) {
        const bar = active.parentElement;
        bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
    }
    // Idem para a fase aberta da Copa KHC.
    const phase = view.querySelector('.copa-phases [aria-pressed="true"]');
    if (phase) {
        const bar = phase.parentElement;
        bar.scrollLeft = phase.offsetLeft - bar.offsetLeft - (bar.clientWidth - phase.offsetWidth) / 2;
    }
}

/** Render completo (shell + aba) e sincroniza a URL. */
function render() {
    renderShell();
    renderView();
    syncHash();
}

// -----------------------------------------------------------------------------
// Dados
// -----------------------------------------------------------------------------

// Cada loadData() recebe um número; só a mais recente pode aplicar o
// resultado (troca de temporada no meio do fetch não mistura dados).
let _loadSeq = 0;

/**
 * Busca as ligas da temporada selecionada na Sleeper (com cache de reserva)
 * e renderiza.
 */
async function loadData() {
    const seq = ++_loadSeq;
    const season = appState.season;
    const config = KHC_CONFIG[season];

    appState.loadState = 'loading';
    appState.leagues = [];
    appState.rosterData = [];
    appState.failedLeagues = [];
    appState.lastError = null;
    appState.isFromCache = false;
    resetRoundCache();
    resetPowerCache();
    resetChancesCache();
    resetBracketCache();
    resetAlsoCache();
    resetCopaCache();
    resetHubCache();
    appState.copaPhase = null;
    Object.keys(_guillotine).forEach(k => delete _guillotine[k]);
    render();

    // Temporada fechada: só o data/<ano>.json (registro imutável, sem Sleeper)
    const archived = isSeasonFinalized(season) ? leaguesFromFinalizedSeason(getFinalizedSeason(season)) : null;
    const validLeagues = archived ? [] : config ? config.leagues.filter(l => !l.id.includes('placeholder')) : [];
    const settled = archived
        ? archived.map(value => ({ status: 'fulfilled', value }))
        : await Promise.allSettled(validLeagues.map(l => fetchLeagueData(l)));
    if (seq !== _loadSeq) return;

    const ok = [];
    const failed = [];
    settled.forEach((r, i) => {
        if (r.status === 'fulfilled' && r.value) ok.push(r.value);
        else failed.push(validLeagues[i].tier);
    });

    let leagues = ok;
    if (ok.length) {
        appState.lastUpdated = Date.now();
        // só guarda carga completa (e ao vivo): uma parcial apagaria séries do cache
        if (!failed.length && !archived) saveToCache(season, ok);
    } else {
        const cached = getFromCache(season);
        if (cached && Array.isArray(cached.data) && cached.data.length) {
            leagues = cached.data;
            appState.isFromCache = true;
            appState.lastUpdated = Date.now() - cached.age;
        }
    }

    appState.leagues = leagues;
    appState.rosterData = leagues.flatMap(l => l.teams || []);
    appState.leaguesBySeason[season] = leagues;
    appState.failedLeagues = leagues.length && !appState.isFromCache ? failed : [];
    appState.loadState = leagues.length ? 'ready' : 'error';
    render();

    if (appState.pendingPlayer) {
        const player = appState.pendingPlayer;
        appState.pendingPlayer = null;
        openPlayerDrawer(player, { fromHash: true });
    }
}

// -----------------------------------------------------------------------------
// Eventos
// -----------------------------------------------------------------------------

function bindEvents() {
    window.addEventListener('hashchange', () => {
        if (!isDrawerCloseHash()) applyHash();
    });

    document.addEventListener('click', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        const hubStep = target.closest('[data-hub-step]');
        if (hubStep) {
            appState.hubPaused = true;   // assumiu o controle: para de passar sozinho
            hubGo((appState.hubSlide || 0) + Number(hubStep.getAttribute('data-hub-step')));
            return;
        }
        const hubCard = target.closest('[data-hub-slide]');
        if (hubCard) {
            appState.hubPaused = true;   // escolheu um: para de passar sozinho
            hubGo(Number(hubCard.getAttribute('data-hub-slide')));
            return;
        }

        const copaView = target.closest('[data-copa-view]');
        if (copaView) {
            appState.copaLeagueView = copaView.getAttribute('data-copa-view') === 'jogos' ? 'jogos' : 'tabela';
            renderView();
            return;
        }
        const copaWeek = target.closest('[data-copa-week]');
        if (copaWeek) {
            appState.copaWeek = Number(copaWeek.getAttribute('data-copa-week'));
            renderView();
            return;
        }

        const copaBtn = target.closest('[data-copa-phase]');
        if (copaBtn) {
            appState.copaPhase = Number(copaBtn.getAttribute('data-copa-phase'));
            renderView();
            return;
        }

        const hrefBtn = target.closest('button[data-href]');
        if (hrefBtn) {
            const h = hrefBtn.getAttribute('data-href');
            if (/^#\/[a-z]+(\/rodada)?$/.test(h)) location.hash = h;
            return;
        }

        const viewBtn = target.closest('[data-ligas-view]');
        if (viewBtn) {
            const v = viewBtn.getAttribute('data-ligas-view');
            appState.ligasViewChosen = true;
            // Rodada tem rota própria (#/rodada/…, com a semana)
            if (v === 'rodada') {
                location.hash = hashFor('rodada', appState.season, appState.series, appState.matchWeek);
                return;
            }
            appState.ligasView = v === 'chances' || v === 'chaveamento' ? v : 'tabela';
            try { localStorage.setItem('khc_ligas_view', appState.ligasView); } catch (err) { /* sem storage */ }
            if (appState.tab === 'rodada') location.hash = hashFor('ligas', appState.season, appState.series);
            else renderView();
            return;
        }

        const exportBtn = target.closest('[data-action="export-download"], [data-action="export-share"]');
        if (exportBtn) {
            exportStandings(exportBtn, exportBtn.getAttribute('data-action') === 'export-share' ? 'share' : 'download');
            return;
        }

        if (target.closest('[data-action="reload"]')) {
            loadData();
            return;
        }

        const filter = target.closest('[data-top-filter]');
        if (filter) {
            appState.topFilter = filter.getAttribute('data-top-filter');
            renderView();
        }
    });

    document.addEventListener('pointerdown', (e) => {
        if (e.target instanceof Element && e.target.closest('[data-action="export-share"]')) prefetchExport();
    });

    // Busca de jogador (topo da aba Ligas): atualiza só os resultados
    document.addEventListener('input', (e) => {
        if (e.target && e.target.id === 'playerSearch') updatePlayerSearch(e.target.value);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || !e.target || e.target.id !== 'playerSearch') return;
        const first = searchPlayers(e.target.value)[0];
        if (first) {
            e.preventDefault();
            openPlayerDrawer(first.user);
        }
    });

    document.addEventListener('change', (e) => {
        if (e.target && e.target.matches && e.target.matches('[data-season-select]')) {
            const year = e.target.value;
            if (year !== appState.season && KHC_CONFIG[year]) location.hash = hashFor(appState.tab, year, appState.series);
            return;
        }
        if (e.target && e.target.matches && e.target.matches('[data-week-select][data-week-base]')) {
            location.hash = e.target.getAttribute('data-week-base') + Number(e.target.value);
            return;
        }
        if (e.target && e.target.matches && e.target.matches('[data-week-select]')) {
            location.hash = hashFor('rodada', appState.season, appState.series, Number(e.target.value));
            return;
        }
        if (e.target && e.target.id === 'incElite') {
            appState.includeElite = e.target.checked;
            if (!appState.includeElite && appState.topFilter === 'elite') appState.topFilter = 'all';
            renderView();
        }
    });

    // Atualiza o "há X min" da pílula de status.
    setInterval(() => {
        const ago = document.querySelector(`#${DOM_IDS.STATUS} .status__ago`);
        if (ago) ago.textContent = agoText();
    }, STATUS_TICK_MS);
}

async function init() {
    cleanOldCache();
    applyHash({ initial: true });
    bindEvents();
    render();

    // Semana atual da NFL (Sleeper) — não bloqueia o carregamento.
    fetchNflState().then(state => {
        appState.nflState = state;
        if (appState.loadState !== 'loading') render();
    });

    // Temporadas finalizadas (JSON estático): necessárias para medalhas,
    // Lendas, Temporadas e perfil. Falha não bloqueia o resto.
    try {
        await preloadFinalizedSeasons();
    } catch (e) {
        console.warn('Falha ao carregar temporadas finalizadas:', e);
    }

    loadData();
}

document.addEventListener('DOMContentLoaded', init);
