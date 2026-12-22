// =============================================================================
// UI / DRAWER — Perfil do jogador.
//
//   - Desktop: lateral direita 420px. Celular: bottom sheet a partir de 8vh.
//   - Fecha com o botão, Esc ou clique no fundo; foco volta para quem abriu.
//   - Trava de scroll compartilhada (lockBodyScroll) + focus trap.
//   - URL: #/jogador/<usuario> (compartilhável). Ao fechar, volta à URL
//     anterior via history.replaceState.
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
     * @returns {Array<{season:number, serie:string, team:string, w:number, l:number, pts:number, active:true, avatar:string}>}
     */
    function activeRowsFor(username) {
        const out = [];
        const ids = playerIdsFor(username);
        activeYearsLoaded().forEach(year => {
            (appState.leaguesBySeason[year] || []).forEach(league => {
                league.teams.filter(t => t.ownerName === username || (t.ownerId && ids.includes(t.ownerId))).forEach(t => {
                    out.push({
                        season: Number(year),
                        serie: tierToSeriesId(league.info.tier),
                        team: t.teamName,
                        w: t.wins,
                        l: t.losses,
                        pts: t.fpts,
                        active: true,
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
        history = history.filter(h => !h.guillotine);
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

    /**
     * Linha do histórico.
     * @returns {string}
     */
    function renderHistoryRow(h) {
        const tier = seriesIdToTier(h.serie);
        let badge;
        if (h.guillotine) badge = `<span class="chip ${h.alive ? 'chip--alive' : 'chip--final'}">${guillotineStatusLabel(h)}</span>`;
        else if (h.active) badge = '<span class="chip chip--live-soft">Em andamento</span>';
        else if (h.rank >= 1 && h.rank <= 3) badge = medalHTML(h.rank);
        else if (h.rank) badge = `<span class="chip chip--final">${h.rank}º</span>`;
        if (h.relegated) badge = `<span class="chip chip--down">${h.rank}º · caiu</span>`;
        else badge = '';
        return `<div class="history-row">
            ${crestHTML(tier, 34)}
            <span class="grow">
                <b>${h.season} · ${escapeHtml(seriesNameById(h.serie))}</b>
                <span class="team__name history-row__team" dir="auto">${escapeHtml(h.team)} · ${h.guillotine ? '' : `${h.w}–${h.l} · `}${fmtPts(h.pts)} pts</span>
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
        return {
            username: sanitizeString(username, 64, 'Jogador'),
            avatarId: findAvatarId(username, activeRows),
            current: TIER_ORDER.filter(t => activeRows.some(r => r.serie === SERIES_META[t].id)),
            trophies: career.trophies,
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

        if (!_isOpen) {
            _lastFocusedTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            _hashBeforeOpen = opts.fromHash ? null : location.hash;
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
        if (location.hash !== target) history.replaceState(null, '', target);

        requestAnimationFrame(() => {
            const btn = drawer.querySelector('.drawer__close');
            if (btn) btn.focus();
        });
    }

    /** Fecha o perfil, restaura foco e URL. */
    function closePlayerDrawer() {
        if (!_isOpen) return;
        getDrawer().hidden = true;
        getScrim().hidden = true;
        _isOpen = false;
        _currentUser = null;
        unlockBodyScroll();
        document.removeEventListener('keydown', handleKeydown);

        const back = _hashBeforeOpen || hashFor(appState.tab, appState.season, appState.series);
        history.replaceState(null, '', back);
        _hashBeforeOpen = null;

        if (_lastFocusedTrigger && document.contains(_lastFocusedTrigger)) {
            _lastFocusedTrigger.focus();
        }
        _lastFocusedTrigger = null;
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
            if (appState.tab === 'ligas') renderView();   // atalho "Minha situação"
            return;
        }
        if (target.closest('[data-close-drawer]')) {
            closePlayerDrawer();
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
        content.innerHTML = renderDrawerContent(_currentUser);
        renderIcons(content);
        content.scrollTop = scroll;
    }

    window.openPlayerDrawer = openPlayerDrawer;
    window.refreshPlayerDrawer = refreshPlayerDrawer;
    window.closePlayerDrawer = closePlayerDrawer;
    window.isPlayerDrawerOpen = isPlayerDrawerOpen;
    window.profileModel = profileModel;
    /** @returns {string|null} usuário do perfil aberto */
    window.currentDrawerUser = () => (_isOpen ? _currentUser : null);
})();
