// =============================================================================
// UI / DRAWER — Perfil do jogador.
//
//   - Desktop: lateral direita 420px. Celular: bottom sheet a partir de 8vh.
//   - Fecha com o botão, Esc ou clique no fundo; foco volta para quem abriu.
//   - Trava de scroll compartilhada (lockBodyScroll) + focus trap.
//   - URL: #/jogador/<usuario> (compartilhável; sem diferenciar maiúsculas).
//     Abrir cria uma entrada no histórico: o Voltar do celular fecha o perfil
//     e fica na mesma tela. Usuário desconhecido: "Jogador não encontrado".
//
// Conteúdo: avatar + nome + séries atuais · Conquistas (4 tiles; zeradas
// apagadas) · Carreira (totais sobre o histórico exibido, 1 casa decimal) ·
// Histórico (escudo + ano · série + time · V–D · pts + medalha/posição ou
// "Em andamento").
//
// Botões Baixar / Compartilhar: o perfil vira PNG (ui/export.js).
//
// Abre a partir de qualquer elemento [data-user] (delegação no document).
// Depende de: config, sanitize, data, derivations, icons, ui/helpers
// =============================================================================

(function () {
    'use strict';

    let _lastFocusedTrigger = null;
    let _hashBeforeOpen = null;
    let _isOpen = false;
    let _currentUser = null;
    let _pushed = false;       // abrir criou uma entrada no histórico
    let _ignoreHash = null;    // hashchange do próprio fechamento (nada a redesenhar)

    const getDrawer = () => document.getElementById('player-drawer');
    const getScrim = () => document.getElementById('scrim');

    /**
     * Anos em andamento já carregados nesta sessão (não finalizados).
     * @returns {string[]}
     */
    function activeYearsLoaded() {
        return Object.keys(appState.leaguesBySeason).filter(y => !isSeasonFinalized(y));
    }

    /**
     * Linhas do histórico vindas das temporadas em andamento já carregadas.
     * @param {string} username
     * @returns {Array<{season:number, serie:string, team:string, w:number, l:number, pts:number, active:boolean, rank?:number, avatar:string}>}
     */
    function activeRowsFor(username) {
        const out = [];
        const ids = playerIdsFor(username);
        activeYearsLoaded().forEach(year => {
            (appState.leaguesBySeason[year] || []).forEach(league => {
                const final = closedLeagueTeams(league);   // já encerrada no Sleeper
                league.teams.filter(t => t.ownerName === username || (t.ownerId && ids.includes(t.ownerId))).forEach(t => {
                    out.push({
                        season: Number(year),
                        serie: tierToSeriesId(league.info.tier),
                        team: t.teamName,
                        w: t.wins,
                        l: t.losses,
                        pts: t.fpts,
                        active: !final,
                        rank: final ? final.indexOf(t) + 1 : undefined,
                        avatar: t.avatar,
                        // guilhotina: sem V–D; mostra se segue vivo
                        guillotine: isGuillotine(league.info.tier),
                        alive: !isChopped(t)
                    });
                });
            });
        });
        return out;
    }

    /**
     * Histórico combinado (finalizadas + em andamento), mais recente primeiro;
     * na mesma temporada, segue TIER_ORDER (Elite primeiro).
     * @param {Career} career
     * @param {Array} activeRows
     * @returns {Array}
     */
    function buildHistory(career, activeRows) {
        const out = career.history.slice();
        activeRows.forEach(r => {
            if (!out.some(h => h.season === r.season && h.serie === r.serie)) out.push(r);
        });
        const order = id => TIER_ORDER.indexOf(seriesIdToTier(id));
        out.sort((a, b) => (b.season - a.season) || (order(a.serie) - order(b.serie)));
        return out;
    }

    /**
     * Totais de carreira sobre o histórico exibido. Elite + série regular na
     * mesma temporada somam jogos, mas contam como uma temporada.
     * @param {Array} history
     * @returns {{seasons:number, wins:number, losses:number, pts:number}}
     */
    function statsFromHistory(history) {
        let wins = 0, losses = 0, pts = 0;
        // Guilhotina fica fora dos totais (sem V–D, pontos de outra natureza)
        // e a Champions também (só o pódio, sem V–D)
        history = history.filter(h => !h.guillotine && !h.cup);
        history.forEach(h => {
            wins += Number(h.w) || 0;
            losses += Number(h.l) || 0;
            pts += Number(h.pts) || 0;
        });
        return { seasons: new Set(history.map(h => h.season)).size, wins, losses, pts };
    }

    /**
     * Avatar mais recente conhecido do jogador.
     * @returns {string|undefined}
     */
    function findAvatarId(username, activeRows) {
        const live = activeRows.find(r => r.avatar);
        if (live) return live.avatar;
        const ids = playerIdsFor(username);
        for (const season of getFinalizedSeasons()) {
            for (const s of season.series) {
                const t = s.teams.find(x => (x.user === username || (x.userId && ids.includes(String(x.userId)))) && x.avatarId);
                if (t) return t.avatarId;
            }
        }
        return undefined;
    }

    /** Texto da linha do histórico: "Time · 9–5 · 1800 pts" (tela e PNG). */
    function historyRowText(h) {
        if (h.cup) return h.team;
        return `${h.team} · ${h.guillotine ? '' : `${h.w}–${h.l} · `}${fmtPts(h.pts)} pts`;
    }

    /**
     * Nome certo de um jogador vindo da URL (sem diferenciar maiúsculas e
     * acentos), ou null se ninguém tem esse nome.
     * @param {string} username
     * @returns {string|null}
     */
    function resolvePlayer(username) {
        const players = playerIndex();
        if (playerIdsFor(username).length || players.some(p => p.user === username)) return username;
        const hit = players.find(p => foldText(p.user) === foldText(username));
        return hit ? hit.user : null;
    }

    /** Conteúdo do perfil quando o usuário da URL não existe. */
    function unknownPlayerHTML(username) {
        return `<header class="drawer__hd">
                <div class="grow"><h2 class="display drawer__title drawer__title--wrap" id="drawer-title">Jogador não encontrado</h2></div>
                <button type="button" class="icon-btn drawer__close" data-close-drawer aria-label="Fechar">${IconRegistry.close({ size: 20 })}</button>
            </header>
            <div class="drawer__body">
                <p>Ninguém na KHC com o usuário <b dir="auto">${escapeHtml(sanitizeString(username, 64, ''))}</b>. Confira o nome no Sleeper ou use a busca em <a href="#/ligas" data-close-drawer>Ligas</a>.</p>
            </div>`;
    }

    /**
     * Linha do histórico.
     * @returns {string}
     */
    function renderHistoryRow(h) {
        const tier = seriesIdToTier(h.serie);
        let badge = '';
        if (h.guillotine) badge = `<span class="chip ${h.alive ? 'chip--alive' : 'chip--final'}">${guillotineStatusLabel(h)}</span>`;
        else if (h.active) badge = '<span class="chip chip--live-soft">Em andamento</span>';
        else if (h.relegated) badge = `<span class="chip chip--down">${h.rank}º · caiu</span>`;
        else if (h.rank >= 1 && h.rank <= 3) badge = medalHTML(h.rank);
        else if (h.rank) badge = `<span class="chip chip--final">${h.rank}º</span>`;
        return `<div class="history-row">
            ${crestHTML(tier, 34)}
            <span class="grow">
                <b>${h.season} · ${escapeHtml(seriesNameById(h.serie))}</b>
                <span class="team__name history-row__team" dir="auto">${escapeHtml(historyRowText(h))}</span>
            </span>
            ${badge}
        </div>`;
    }

    /**
     * Dados do perfil (usado pelo drawer e pela imagem exportada).
     * @param {string} username
     * @returns {{username: string, avatarId: (string|undefined), current: string[],
     *            trophies: Object<string, number>, stats: Object, winRate: string, history: Array}}
     */
    function profileModel(username) {
        const career = careerForUser(username, getFinalizedSeasons(), playerIdsFor(username));
        const activeRows = activeRowsFor(username);
        const moves = seriesMovements(buildHistory(career, activeRows));
        const history = moves.history;
        const stats = statsFromHistory(history);
        const games = stats.wins + stats.losses;
        // liga encerrada antes do fechamento da temporada: a medalha já conta
        const trophies = { ...career.trophies };
        activeRows.forEach(r => { const k = ['gold', 'silver', 'bronze', 'fourth'][r.rank - 1]; if (k) trophies[k]++; });
        return {
            username: sanitizeString(username, 64, 'Jogador'),
            avatarId: findAvatarId(username, activeRows),
            current: TIER_ORDER.filter(t => activeRows.some(r => r.serie === SERIES_META[t].id)),
            trophies,
            relegations: moves.relegations,
            stats,
            winRate: games > 0 ? Math.round((stats.wins / games) * 100) + '%' : '—',
            history
        };
    }

    /**
     * HTML do perfil.
     * @param {string} username
     * @returns {string}
     */
    function renderDrawerContent(username) {
        if (!resolvePlayer(username)) return unknownPlayerHTML(username);
        const p = profileModel(username);
        const { stats, winRate, history, current } = p;
        const career = { trophies: p.trophies };

        const trophyTiles = MEDAL_KEYS.map((k, i) => {
            const v = career.trophies[k] || 0;
            return `<div class="tile tile--medal${v ? '' : ' is-zero'}">
                ${v ? medalHTML(i + 1) : `<span class="medal medal--off">${i + 1}</span>`}
                <span class="num">${v}</span>
                <small>${MEDAL_LABELS[k]}</small>
            </div>`;
        }).join('') + `<div class="tile tile--medal tile--down${p.relegations ? '' : ' is-zero'}">
                <span class="medal medal--down" aria-hidden="true">${IconRegistry.arrowDown({ size: 16 })}</span>
                <span class="num">${p.relegations}</span>
                <small>${p.relegations === 1 ? 'Rebaixamento' : 'Rebaixamentos'}</small>
            </div>`;

        const statTiles = [
            ['Temporadas', stats.seasons],
            ['V–D', `${stats.wins}–${stats.losses}`],
            // geral: inclui a temporada em andamento e a Elite (as Lendas usam
            // só temporadas fechadas e só as divisões)
            ['Aproveitamento geral', winRate, 'Inclui a temporada atual e a Elite'],
            ['Pontos totais', fmtPts(stats.pts)],
        ].map(([k, v, note]) => `<div class="tile"><div class="eyebrow">${k}</div><div class="num">${v}</div>${note ? `<small class="tile__note">${note}</small>` : ''}</div>`).join('');

        return `
            <header class="drawer__hd">
                ${avatarHTML({ avatarId: p.avatarId, name: username, size: 'lg' })}
                <div class="grow">
                    <h2 class="display drawer__title" id="drawer-title" dir="auto">${escapeHtml(p.username)}</h2>
                    ${current.length ? `<div class="drawer__pills">${current.map(seriesPillHTML).join('')}</div>` : ''}
                    <div class="export-actions drawer__actions" role="group" aria-label="Exportar perfil como imagem">
                        <button type="button" class="export-btn" data-action="export-download" aria-label="Baixar perfil de ${escapeHtml(p.username)} como imagem">
                            <span data-icon="download" data-size="18"></span><span class="export-btn__label">Baixar</span>
                        </button>
                        ${canShareFiles() ? `<button type="button" class="export-btn" data-action="export-share" aria-label="Compartilhar perfil de ${escapeHtml(p.username)} como imagem">
                            <span data-icon="share" data-size="18"></span><span class="export-btn__label">Compartilhar</span>
                        </button>` : ''}
                    </div>
                </div>
                <button type="button" class="icon-btn drawer__close" data-close-drawer aria-label="Fechar perfil">${IconRegistry.close({ size: 20 })}</button>
            </header>
            <div class="drawer__body">
                ${situationHTML(username)}
                <section aria-labelledby="drawer-conq"><h3 class="eyebrow" id="drawer-conq">Conquistas</h3>
                    <div class="tiles tiles--4">${trophyTiles}</div></section>
                <section aria-labelledby="drawer-car"><h3 class="eyebrow" id="drawer-car">Carreira</h3>
                    <div class="tiles">${statTiles}</div></section>
                ${history.length ? `<section aria-labelledby="drawer-hist"><h3 class="eyebrow" id="drawer-hist">Histórico</h3>
                    <div class="history">${history.map(renderHistoryRow).join('')}</div></section>` : ''}
            </div>`;
    }

    // ---------- Focus trap ----------

    function getFocusable(root) {
        const sel = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
        return Array.from(root.querySelectorAll(sel));
    }

    function handleKeydown(e) {
        if (!_isOpen) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closePlayerDrawer();
            return;
        }
        if (e.key !== 'Tab') return;
        const focusable = getFocusable(getDrawer());
        if (!focusable.length) { e.preventDefault(); return; }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || !getDrawer().contains(document.activeElement))) {
            e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault(); first.focus();
        }
    }

    // ---------- API pública ----------

    /**
     * Abre o perfil de um jogador.
     * @param {string} username
     * @param {{fromHash?: boolean}} [opts] fromHash: a URL já é #/jogador/…
     */
    function openPlayerDrawer(username, opts = {}) {
        const drawer = getDrawer();
        if (!drawer || !username) return;
        username = resolvePlayer(username) || username;

        const wasOpen = _isOpen;
        if (!wasOpen) {
            _lastFocusedTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            _hashBeforeOpen = opts.fromHash ? null : location.hash;
            // pela URL (Avançar do navegador): a entrada pode já ser nossa
            _pushed = !opts.fromHash || !!(history.state && history.state.khcDrawer);
            lockBodyScroll();
            document.addEventListener('keydown', handleKeydown);
        }

        const content = document.getElementById('drawer-content');
        content.innerHTML = renderDrawerContent(username);
        renderIcons(content);
        _currentUser = username;
        drawer.hidden = false;
        getScrim().hidden = false;
        _isOpen = true;

        const target = '#/jogador/' + encodeURIComponent(username);
        if (location.hash !== target) {
            if (wasOpen || opts.fromHash) history.replaceState(history.state, '', target);
            else history.pushState({ khcDrawer: true }, '', target);
        } else if (!wasOpen && !opts.fromHash) _pushed = false;

        requestAnimationFrame(() => {
            const btn = drawer.querySelector('.drawer__close');
            if (btn) btn.focus();
        });
    }

    /**
     * Fecha o perfil, restaura foco e URL.
     * @param {{keepUrl?: boolean}} [opts] keepUrl: a URL já mudou (Voltar) ou
     *   vai mudar (link do perfil)
     * @returns {boolean} true se a URL já é a de antes de abrir (tela intacta)
     */
    function closePlayerDrawer(opts = {}) {
        if (!_isOpen) return false;
        const user = _currentUser;
        getDrawer().hidden = true;
        getScrim().hidden = true;
        _isOpen = false;
        _currentUser = null;
        unlockBodyScroll();
        document.removeEventListener('keydown', handleKeydown);

        const before = _hashBeforeOpen;
        const untouched = before !== null && location.hash === before;
        if (!opts.keepUrl) {
            if (_pushed) {
                _ignoreHash = before;
                history.back();
            } else history.replaceState(null, '', before || hashFor(appState.tab, appState.season, appState.series, appState.matchWeek));
        }
        _hashBeforeOpen = null;
        _pushed = false;

        // a tela pode ter sido redesenhada com o perfil aberto: acha o mesmo botão
        const trigger = _lastFocusedTrigger && document.contains(_lastFocusedTrigger) && _lastFocusedTrigger !== document.body
            ? _lastFocusedTrigger
            : user && document.querySelector(`#view [data-user="${CSS.escape(user)}"]`);
        if (trigger) trigger.focus({ preventScroll: true });
        _lastFocusedTrigger = null;
        return untouched;
    }

    /** O hashchange atual é só o do fechamento do perfil? (consome o aviso) */
    function isDrawerCloseHash() {
        const same = _ignoreHash !== null && location.hash === _ignoreHash;
        _ignoreHash = null;
        return same;
    }

    /** @returns {boolean} */
    function isPlayerDrawerOpen() {
        return _isOpen;
    }

    // ---------- Delegação ----------

    document.addEventListener('click', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;
        const rememberBtn = target.closest('[data-remember-user]');
        if (rememberBtn) {
            const user = rememberBtn.getAttribute('data-remember-user');
            rememberUser(rememberedUser() === user ? null : user);
            refreshPlayerDrawer();
            if (['hub', 'ligas', 'rodada'].includes(appState.tab)) renderView();   // "Minha situação" e "Minha KHC"
            return;
        }
        const closer = target.closest('[data-close-drawer]');
        if (closer) {
            const href = closer.getAttribute('href');
            const newTab = e.ctrlKey || e.metaKey || e.shiftKey;
            if (href && newTab) return;
            if (href) {
                // link do perfil: ocupa a entrada do perfil no histórico
                e.preventDefault();
                closePlayerDrawer({ keepUrl: true });
                location.replace(href);
            } else closePlayerDrawer();
            return;
        }
        const trigger = target.closest('[data-user]');
        if (trigger && !getDrawer().contains(trigger)) {
            const user = trigger.getAttribute('data-user');
            if (user) openPlayerDrawer(user);
        }
    });

    /** Redesenha o perfil aberto (chances e Copa chegam depois). */
    function refreshPlayerDrawer() {
        if (!_isOpen || !_currentUser) return;
        const content = document.getElementById('drawer-content');
        const scroll = content.scrollTop;
        const active = document.activeElement;
        const focus = content.contains(active) ? refindSelector(active) : null;
        content.innerHTML = renderDrawerContent(_currentUser);
        renderIcons(content);
        content.scrollTop = scroll;
        const el = (focus && content.querySelector(focus)) || content.querySelector('.drawer__close');
        el.focus({ preventScroll: true });
    }

    window.openPlayerDrawer = openPlayerDrawer;
    window.refreshPlayerDrawer = refreshPlayerDrawer;
    window.closePlayerDrawer = closePlayerDrawer;
    window.isPlayerDrawerOpen = isPlayerDrawerOpen;
    window.isDrawerCloseHash = isDrawerCloseHash;
    window.historyRowText = historyRowText;
    window.profileModel = profileModel;
    /** @returns {string|null} usuário do perfil aberto */
    window.currentDrawerUser = () => (_isOpen ? _currentUser : null);
})();
