// =============================================================================
// TAB / LIGAS — Classificação de uma série por vez.
//
//   - Abas por série (escudo + nome, borda na cor da liga).
//   - Tabela # · Time · V–D · PF · PC (PC some < 1024px).
//   - Zonas por temporada (KHC_CONFIG[ano].rules): acesso, playoffs,
//     rebaixamento. A série mais alta não tem acesso; a mais baixa não tem
//     rebaixamento; a Elite é paralela (só playoffs).
//   - Temporada finalizada: ordem e medalhas pela classificação final
//     (data/<ano>.json — 1º–4º pelos playoffs, 5º+ pela temporada regular).
//   - Lateral: líderes (ou campeões) das outras séries.
//   - Busca "Como estou na KHC?" no topo (ui/situacao.js).
//   - Aba Copa KHC (tabs/copa.js), quando a temporada tem copa configurada.
//   - Seletor Tabela | Chances | Rodada | Playoffs: Chances troca PF/PC por
//     Playoffs % e Queda % (tabs/chances.js), só com a temporada regular em
//     andamento; Rodada mostra os confrontos da semana (tabs/rodada.js, rota
//     #/rodada/…); Playoffs mostra o chaveamento (tabs/chaveamento.js).
//   - Botões Baixar / Compartilhar: a tabela vira PNG (js/ui/export.js).
//
// Lê: appState.leagues, appState.season, appState.series, appState.failedLeagues
// Depende de: config, sanitize, data, ui/helpers
// =============================================================================

let _finalIndexCache = null;
let _finalIndexCacheSeason = null;

/**
 * Índice da classificação final da temporada selecionada:
 * `{ seriesName: { <userId ou nome>: { rank, trophy } } }`. Vazio se não
 * finalizada. Chave pelo id permanente do Sleeper (o nome de exibição pode
 * mudar) e, como reserva, pelo nome. Use finalEntryOf(). Memoizado por temporada.
 * @returns {Object<string, Object<string, {rank: number, trophy: (string|null)}>>}
 */
function getFinalStandingsIndex() {
    const currentSeason = appState.season;
    if (_finalIndexCacheSeason === currentSeason && _finalIndexCache) {
        return _finalIndexCache;
    }
    const idx = {};
    const season = getFinalizedSeason(currentSeason);
    if (season) {
        season.series.forEach(srs => {
            idx[srs.name] = {};
            (srs.teams || []).forEach(t => {
                const entry = { rank: t.rank, trophy: t.trophy || null, relegated: !!t.relegated };
                if (t.userId) idx[srs.name][`id:${t.userId}`] = entry;
                idx[srs.name][t.user] = entry;
            });
        });
    }
    _finalIndexCache = idx;
    _finalIndexCacheSeason = currentSeason;
    return idx;
}

/** Entrada da classificação final de um time (pelo id; senão, pelo nome). */
function finalEntryOf(seriesIdx, t) {
    if (!seriesIdx) return null;
    return (t.ownerId && seriesIdx[`id:${t.ownerId}`]) || seriesIdx[t.ownerName] || null;
}

/**
 * Ordena os times pela classificação final quando houver. Times sem
 * entrada no snapshot vão para o fim, mantendo a ordem original.
 * @param {Array} teams
 * @param {Object<string, {rank: number}>|undefined} seriesIdx
 * @returns {Array}
 */
function sortByFinalStandings(teams, seriesIdx) {
    if (!seriesIdx) return teams;
    const rankOf = t => (finalEntryOf(seriesIdx, t) ? finalEntryOf(seriesIdx, t).rank : Infinity);
    return teams
        .map((t, i) => ({ t, i }))
        .sort((a, b) => (rankOf(a.t) - rankOf(b.t)) || (a.i - b.i))
        .map(x => x.t);
}

/**
 * Ligas da temporada ordenadas por TIER_ORDER (Elite, A, B, …).
 * @param {Array} leagues
 * @returns {Array}
 */
function sortLeagues(leagues) {
    return leagues.slice().sort((a, b) =>
        TIER_ORDER.indexOf(a.info.tier) - TIER_ORDER.indexOf(b.info.tier));
}

/**
 * Tier efetivo da aba Ligas: o selecionado, ou Série A, ou a primeira.
 * @param {Array} leagues já ordenadas
 * @returns {string|null}
 */
function resolveSeriesTier(leagues) {
    leagues = leagues.filter(l => !isGuillotine(l.info.tier));   // a Guilhotina tem página própria
    if (!leagues.length) return null;
    if (leagues.some(l => l.info.tier === appState.series)) return appState.series;
    // Copa KHC: aba da Ligas sem liga no Sleeper (só a aba Ligas a mostra)
    if (isCup(appState.series) && copaConfig() && appState.tab === 'ligas') return appState.series;
    return leagues.some(l => l.info.tier === 'serie-a') ? 'serie-a' : leagues[0].info.tier;
}

/**
 * Quantos sobem / descem / vão aos playoffs nesta série.
 * As séries regulares da temporada vêm da config (não só das que
 * carregaram), para a mais baixa ser identificada corretamente.
 *
 * Critérios diferentes (regra da liga):
 *   - rebaixamento: classificação da temporada regular → dá para marcar
 *     os últimos já durante a temporada;
 *   - promoção: campeão, vice e 3º DOS PLAYOFFS → só é marcada na
 *     temporada finalizada (a ordem final já vem dos playoffs). Durante a
 *     temporada não há "zona de acesso": qualquer time dos playoffs pode subir.
 *
 * @param {string} tier
 * @param {boolean} finalized
 * @returns {{up: number, promote: number, down: number, playoff: number, isElite: boolean}}
 *          up: linhas marcadas como acesso · promote: quantos sobem pela regra
 */
function zonesFor(tier, finalized) {
    const cfg = KHC_CONFIG[appState.season] || {};
    const rules = cfg.rules || { promote: 0, relegate: 0, playoffTeams: 6, elitePlayoffTeams: 4 };
    if (tier === 'elite') {
        return { up: 0, promote: 0, down: 0, playoff: rules.elitePlayoffTeams, isElite: true };
    }
    const regular = (cfg.leagues || [])
        .map(l => l.tier)
        .filter(isRegularSeries)
        .sort((a, b) => TIER_ORDER.indexOf(a) - TIER_ORDER.indexOf(b));
    const isTop = regular[0] === tier;
    const isLowest = regular[regular.length - 1] === tier;
    const promote = isTop ? 0 : rules.promote;
    return {
        up: finalized ? promote : 0,
        promote,
        down: isLowest ? 0 : rules.relegate,
        playoff: rules.playoffTeams,
        isElite: false
    };
}

/**
 * Zona e linha de corte da posição i (0-based) numa série de n times.
 * Compartilhado pela tabela e pela exportação em imagem.
 * @returns {{zone: (''|'promo'|'playoff'|'releg'), cut: (''|'promo'|'playoff'|'releg')}}
 */
function zoneOf(i, n, z, relegated) {
    let zone = '';
    if (i < z.up) zone = 'promo';
    // temporada fechada: quem caiu vem marcado no arquivo (a regra muda por ano)
    else if (z.down && (z.marked ? relegated : i >= n - z.down)) zone = 'releg';
    else if (i < z.playoff) zone = 'playoff';

    let cut = '';
    if (z.up && i === z.up - 1) cut = 'promo';
    else if (z.down && !z.marked && i === n - z.down - 1) cut = 'releg';
    else if (i === z.playoff - 1 && z.playoff < n) cut = 'playoff';
    return { zone, cut };
}

/**
 * Linha da tabela de classificação.
 * @returns {string}
 */
function buildStandingsRow(t, i, n, z, finalEntry, chances) {
    const pos = i + 1;
    const { zone, cut } = zoneOf(i, n, z, finalEntry && finalEntry.relegated);
    const trophy = finalEntry && finalEntry.trophy;
    const posCell = trophy ? medalHTML(pos) : `<span class="pos">${pos}</span>`;
    const wins = sanitizeNumber(t.wins, 0, VALIDATION.MAX_WINS);
    const losses = sanitizeNumber(t.losses, 0, VALIDATION.MAX_LOSSES);

    return `<tr class="${zone ? 'z-' + zone : ''} ${cut ? 'cut-' + cut : ''}">
        <td>${posCell}</td>
        <td class="cell-team">${teamButtonHTML({ user: t.ownerName, team: t.teamName, avatarId: t.avatar })}</td>
        <td class="rec">${wins}–${losses}</td>
        ${chances ? chanceCellsHTML(t, z, chances) : `<td>${fmtPts(t.fpts)}</td>
        <td class="hide-mobile">${fmtPts(t.fptsAgainst)}</td>`}
    </tr>`;
}

/**
 * Células Playoffs % / Queda % (visão Chances).
 * @param {Object} t  time
 * @param {Object} z  zonas
 * @param {{status: string, data?: Object}} odds
 * @returns {string}
 */
function chanceCellsHTML(t, z, odds) {
    const o = odds.status === 'ready' && odds.data.byId ? odds.data.byId[t.teamId] : null;
    const cell = (p, hotCls, hot) => o
        ? `<td class="pct${hot ? ' ' + hotCls : ''}">${fmtPct(p)}</td>`
        : '<td class="pct is-pending">…</td>';
    return cell(o && o.playoffs, 'pct--up', o && o.playoffs >= 0.9)
        + (z.down ? cell(o && o.releg, 'pct--down', o && o.releg >= 0.5) : '');
}

/**
 * Nota da visão Chances (rodada usada e de onde vem o modelo).
 * @returns {string} texto puro
 */
function chancesNote(tier, odds) {
    if (odds.status === 'loading') return 'Calculando chances…';
    if (odds.status === 'error') return 'Não deu pra calcular as chances agora. Tente atualizar.';
    const after = odds.data.afterWeek ? `após a rodada ${odds.data.afterWeek}` : 'antes da rodada 1';
    const league = appState.leagues.find(l => l.info.tier === tier);
    const n = league ? league.teams.length : 0;
    const base = tier === 'elite'
        ? `estimativa do modelo (ainda sem histórico do formato ${n} times / ${odds.data.spots} vagas)`
        : 'calibradas com o histórico de ligas 10 times / 6 vagas do Sleeper';
    return `Chances ${after} · ${ODDS_PARAMS.sims / 1000} mil simulações do resto da temporada regular, ${base}. Atualiza quando a rodada fecha.`;
}

/**
 * "campeão, vice e 3º" para N promovidos pelos playoffs.
 * @param {number} n
 * @returns {string}
 */
function promotedLabel(n) {
    const names = ['campeão', 'vice', '3º', '4º'].slice(0, n);
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' e ' + names[names.length - 1];
}

/**
 * Itens da legenda das zonas (texto puro). Compartilhado pela tabela e pela
 * exportação em imagem.
 * @returns {Array<{mark: (''|'medal'|'promo'|'playoff'|'releg'), text: string}>}
 */
function zoneLegendItems(z, finalized) {
    const items = [];
    if (finalized) items.push({ mark: 'medal', text: 'Pódio pelos playoffs' });
    if (z.up) items.push({ mark: 'promo', text: `Subiram · ${z.up}` });
    const sobem = !finalized && z.promote ? ` · ${promotedLabel(z.promote)} sobem` : '';
    items.push({ mark: 'playoff', text: `Playoffs · top ${z.playoff}${sobem}` });
    if (z.down) items.push({ mark: 'releg', text: `${finalized ? 'Caíram' : 'Rebaixamento'} · ${z.down}` });
    if (z.isElite) items.push({ mark: '', text: 'Liga paralela: não rebaixa' });
    return items;
}

/**
 * Legenda das zonas.
 * @returns {string}
 */
function buildZoneLegend(z, finalized) {
    const items = zoneLegendItems(z, finalized).map(it => {
        let mark = '';
        if (it.mark === 'medal') mark = '<i class="legend__medal"></i>';
        else if (it.mark) mark = `<i style="background:var(--zone-${it.mark})"></i>`;
        return `<span>${mark}${escapeHtml(it.text)}</span>`;
    });
    return `<div class="legend">${items.join('')}</div>`;
}

/**
 * Card lateral "líder / campeão" de outra série (link para a série).
 * @returns {string}
 */
function buildLeaderLink(league, finalized, finalIdx) {
    const meta = SERIES_META[league.info.tier];
    const seriesIdx = finalized ? finalIdx[league.info.name] : undefined;
    const closed = closedLeagueTeams(league);
    const first = closed ? closed[0] : sortByFinalStandings(league.teams, seriesIdx)[0];
    if (!meta || !first) return '';
    return `<a class="leader card" data-league="${meta.league}" href="${hashFor('ligas', appState.season, league.info.tier)}">
        ${crestHTML(league.info.tier, 40)}
        <span class="grow">
            <span class="eyebrow eyebrow--accent">${escapeHtml(meta.name)}${closed ? ' · campeão' : ''}</span>
            <span class="team__name" dir="auto">${escapeHtml(first.teamName)}</span>
        </span>
        <span class="num leader__rec">${first.wins}–${first.losses}</span>
    </a>`;
}

/**
 * Dados da classificação de uma série na temporada selecionada (ordem,
 * zonas, subtítulo). Usado pela aba e pela exportação em imagem.
 * @param {Object} league  item de appState.leagues
 * @returns {{tier: string, meta: Object, teams: Array, z: Object, finalized: boolean,
 *            seriesIdx: (Object|undefined), subtitle: string, view: ('tabela'|'chances'|'chaveamento'),
 *            odds: Object, chancesAvailable: boolean}}
 */
function standingsModel(league) {
    const tier = league.info.tier;
    const finalized = isSeasonFinalized();
    // Visão Chances: só com temporada regular em andamento.
    const odds = finalized ? { status: 'off' } : leagueOdds(league);
    const chancesAvailable = !finalized && !(odds.status === 'ready' && !odds.data.active);
    // Playoffs (semanas 15–17): abre no Chaveamento até a pessoa escolher outra visão,
    // e depois da final, até o fechamento (pódio no Chaveamento)
    const decided = !finalized && (weekLabel() === 'Playoffs' || isSeasonOver());
    const want = decided && !appState.ligasViewChosen ? 'chaveamento' : appState.ligasView;
    const view = want === 'chaveamento' ? 'chaveamento' : chancesAvailable && want === 'chances' ? 'chances' : 'tabela';
    const seriesIdx = finalized ? getFinalStandingsIndex()[league.info.name] : undefined;
    const teams = sortByFinalStandings(league.teams, seriesIdx);
    const closed = finalized ? null : closedLeagueTeams(league);
    const subtitle = closed
        ? `${teams.length} times · Encerrada · campeão: ${closed[0].teamName}`
        : finalized
        ? `${teams.length} times · classificação final ${appState.season}`
        : `${teams.length} times · ${weekLabel() || (isSeasonOver() ? 'Temporada encerrada' : 'Temporada em andamento')} · PPR`;
    const z = zonesFor(tier, finalized);
    // temporada fechada com os rebaixados marcados no arquivo
    if (finalized && seriesIdx && Object.values(seriesIdx).some(e => e.relegated)) z.marked = true;
    return { tier, meta: SERIES_META[tier], teams, z, finalized, seriesIdx, subtitle, view, odds, chancesAvailable };
}

/**
 * Renderiza a aba Ligas.
 * @returns {string} HTML
 */
function renderLigas() {
    const leagues = sortLeagues(appState.leagues);
    const tier = resolveSeriesTier(leagues);
    if (!tier) {
        return stateHTML({ icon: 'trophy', title: 'Nada por aqui ainda', text: 'Nenhuma série desta temporada carregou.' });
    }
    appState.series = tier;

    const league = leagues.find(l => l.info.tier === tier);
    // Visão Rodada (#/rodada/…): a mesma página, com os confrontos da semana
    const isRound = appState.tab === 'rodada';
    // Copa KHC entra nas abas depois da Guilhotina (TIER_ORDER), quando configurada
    // (não na Rodada: a Copa tem os jogos dela); Guilhotina fica em "Também na KHC"
    const tabTiers = leagues.map(l => l.info.tier).filter(t => !isGuillotine(t));
    if (copaConfig() && !isRound) tabTiers.push('copa');
    tabTiers.sort((a, b) => TIER_ORDER.indexOf(a) - TIER_ORDER.indexOf(b));
    const tabs = tabTiers.map(t => {
        const m = SERIES_META[t];
        const current = t === tier;
        const href = isRound ? hashFor('rodada', appState.season, t, appState.matchWeek) : hashFor('ligas', appState.season, t);
        return `<a href="${href}" data-league="${m.league}"${current ? ' aria-current="page"' : ''}>
            ${crestHTML(t, 28)}<span>${escapeHtml(m.short)}</span></a>`;
    }).join('');
    if (isCup(tier)) {
        return `${partialWarningHTML()}${playerSearchHTML()}${premierOffseasonCardHTML()}<nav class="series-tabs" aria-label="Séries">${tabs}</nav>${renderCopa()}`;
    }

    const model = standingsModel(league);
    const { meta, teams, z, finalized, seriesIdx, subtitle, odds, chancesAvailable } = model;
    const view = isRound ? 'rodada' : model.view;
    const chances = view === 'chances' ? odds : null;
    const finalIdx = finalized ? getFinalStandingsIndex() : {};
    const n = teams.length;

    const rows = teams.map((t, i) =>
        buildStandingsRow(t, i, n, z, finalEntryOf(seriesIdx, t), chances)).join('');

    const views = [['tabela', 'Tabela'], ...(chancesAvailable ? [['chances', 'Chances']] : []), ['rodada', 'Rodada'], ['chaveamento', 'Playoffs']];
    const toggle = `<div class="view-switch" role="group" aria-label="O que mostrar">
            ${views.map(([v, label]) => `<button type="button" data-ligas-view="${v}" aria-pressed="${view === v}">${label}</button>`).join('')}
        </div>`;
    const bracket = view === 'chaveamento' ? bracketViewHTML(league) : null;
    const round = view === 'rodada' ? roundViewHTML(league) : null;
    const cardSubtitle = round ? round.subtitle : bracket ? (bracket.subtitle === null ? '' : bracket.subtitle) : subtitle;
    const cols = chances
        ? `<th scope="col" class="th-pct"><abbr title="Chance de ir aos playoffs">Playoffs</abbr></th>
                            ${z.down ? '<th scope="col" class="th-pct"><abbr title="Chance de rebaixamento">Queda</abbr></th>' : ''}`
        : `<th scope="col"><abbr title="Pontos feitos">PF</abbr></th>
                            <th scope="col" class="hide-mobile"><abbr title="Pontos contra">PC</abbr></th>`;

    // Playoffs e Rodada usam a largura toda (sem a lateral de líderes)
    const others = bracket || round ? '' : leagues.filter(l => l.info.tier !== tier && !isGuillotine(l.info.tier))
        .map(l => buildLeaderLink(l, finalized, finalIdx)).join('');

    return `
        ${partialWarningHTML()}
        ${playerSearchHTML()}
        ${premierOffseasonCardHTML()}
        <nav class="series-tabs" aria-label="Séries">${tabs}</nav>
        <div class="${others ? 'grid-2' : ''}">
            <section class="card${round ? ' round' : ''}" data-league="${meta.league}" aria-labelledby="series-title">
                <header class="card__hd">
                    ${crestHTML(tier, 56)}
                    <div class="grow">
                        <h2 class="display" id="series-title">${escapeHtml(meta.name)}</h2>
                        <p>${escapeHtml(cardSubtitle)}</p>
                    </div>
                    ${round ? round.actions : bracket && !bracket.ready ? '' : `<div class="export-actions" role="group" aria-label="Exportar tabela como imagem">
                        <button type="button" class="export-btn" data-action="export-download" aria-label="Baixar tabela da ${escapeHtml(meta.name)} como imagem">
                            <span data-icon="download" data-size="18"></span><span class="export-btn__label">Baixar</span>
                        </button>
                        ${canShareFiles() ? `<button type="button" class="export-btn" data-action="export-share" aria-label="Compartilhar tabela da ${escapeHtml(meta.name)} como imagem">
                            <span data-icon="share" data-size="18"></span><span class="export-btn__label">Compartilhar</span>
                        </button>` : ''}
                    </div>`}
                </header>
                ${toggle}
                ${round ? round.nav + round.body : bracket ? bracket.html : `<div class="table-wrap">
                    <table class="standings${chances ? ' standings--chances' : ''}">
                        <caption class="sr-only">Classificação da ${escapeHtml(meta.name)}</caption>
                        <thead><tr>
                            <th scope="col">#</th>
                            <th scope="col">Time</th>
                            <th scope="col"><abbr title="Vitórias e derrotas">V–D</abbr></th>
                            ${cols}
                        </tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
                ${buildZoneLegend(z, finalized)}
                ${chances ? `<p class="chances-note">${escapeHtml(chancesNote(league.info.tier, odds))}</p>` : ''}`}
            </section>
            ${others ? `<aside class="leaders" aria-label="Outras séries">
                <div class="eyebrow">${finalized ? 'Campeões das outras séries' : 'Líderes das outras séries'}</div>
                ${others}
            </aside>` : ''}
        </div>`;
}

/**
 * Aviso de falha parcial ("Algumas ligas não carregaram · Série C").
 * @returns {string}
 */
function partialWarningHTML() {
    if (!appState.failedLeagues.length) return '';
    const names = appState.failedLeagues
        .map(tier => (SERIES_META[tier] ? SERIES_META[tier].short : tier))
        .map(escapeHtml).join(' e ');
    return `<div class="state-inline" role="status">
        <span data-icon="alert" data-size="18"></span>
        <span>Algumas ligas não carregaram · ${names}</span>
    </div>`;
}
