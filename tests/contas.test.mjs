// Testes das contas que decidem resultado (rodar: node --test tests/).
// Carregam o mesmo código do site (scripts globais) com node:vm, sem rede.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ console });
vm.runInContext(
    (await readFile(resolve(ROOT, 'js/config.js'), 'utf8')) + '\n' +
    (await readFile(resolve(ROOT, 'js/derivations.js'), 'utf8')) +
    '\n;globalThis.__t = { archivedCopaScores, archivedLeague, archivedRound, archivedBracket, archivedSettings, drawUclLeague, resolveUcl, uclTable, KHC_POINTS, pointsFor, pointsKindOf, drawCup, cupPhases, resolveCup, legendsAggregator, careerForUser, seriesMovements, relegatedRosters, fillBracketWinners, finalOrderOf, guillotineCuts, guillotineRanking, simulateOdds, seedFrom, buildOddsInput, KHC_CONFIG, zonesForTest: null };',
    ctx
);
const T = ctx.__t;
// objetos do vm vêm de outro "realm": compara via JSON
const plain = v => JSON.parse(JSON.stringify(v));

// ---------------------------------------------------------------------------
// Pontos KHC
// ---------------------------------------------------------------------------

test('Pontos KHC: séries 12/8/6/4/3/2/1, Elite 14/10/7/5, Copa 10/7/5/2, Guilhotina 0', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(r => T.pointsFor('serie', r)), [12, 8, 6, 4, 3, 2, 1, 0]);
    assert.deepEqual([1, 2, 3, 4, 5].map(r => T.pointsFor('elite', r)), [14, 10, 7, 5, 0]);
    assert.deepEqual([1, 2, 3, 4, 5].map(r => T.pointsFor('copa', r)), [10, 7, 5, 2, 0]);
    assert.equal(T.pointsFor('guilhotina', 1), 0);
    assert.equal(T.pointsFor('serie', 0), 0);
    assert.equal(T.pointsKindOf({ id: 'Elite' }), 'elite');
    assert.equal(T.pointsKindOf({ id: 'G', kind: 'guillotine' }), 'guilhotina');
    assert.equal(T.pointsKindOf({ id: 'Copa', kind: 'cup' }), 'copa');
    assert.equal(T.pointsKindOf({ id: 'C' }), 'serie');
});

const row = (rank, user, w, l, extra = {}) => ({ rank, user, team: `T-${user}`, w, l, pts: 1000, ...extra });

test('Lendas: soma por colocação, Guilhotina fora, desempate títulos → aproveitamento → recente', () => {
    const seasons = [{
        id: 2025, status: 'final', series: [
            { id: 'A', name: 'A', teams: [row(1, 'ana', 10, 4, { trophy: 'gold' }), row(2, 'bia', 12, 2, { trophy: 'silver' }), row(8, 'caio', 5, 9)] },
            { id: 'B', name: 'B', teams: [row(1, 'dani', 8, 6, { trophy: 'gold' }), row(5, 'edu', 7, 7)] },
            { id: 'G', name: 'G', kind: 'guillotine', teams: [{ rank: 1, user: 'caio', team: 'x', pts: 900, cut: 0 }] }
        ]
    }];
    const list = plain(T.legendsAggregator(seasons));
    assert.deepEqual(list.map(e => [e.user, e.points]), [['ana', 12], ['dani', 12], ['bia', 8], ['edu', 3]]);
    // ana e dani: 1 título cada → ana tem melhor aproveitamento (10–4 × 8–6)
    assert.ok(list[0].winPct > list[1].winPct);
    assert.ok(!list.some(e => e.user === 'caio'), 'Guilhotina e 8º não pontuam');
});

test('Lendas e perfil: troca de nome continua ligada pelo userId', () => {
    const seasons = [
        { id: 2026, status: 'final', series: [{ id: 'A', name: 'A', teams: [row(1, 'novoNome', 10, 4, { trophy: 'gold', userId: '42' })] }] },
        { id: 2025, status: 'final', series: [{ id: 'B', name: 'B', teams: [row(2, 'nomeVelho', 9, 5, { trophy: 'silver', userId: '42' })] }] }
    ];
    const list = plain(T.legendsAggregator(seasons, { 42: 'nomeAtual' }));
    assert.equal(list.length, 1);
    assert.equal(list[0].user, 'nomeAtual');
    assert.equal(list[0].points, 12 + 8);
    const career = plain(T.careerForUser('nomeAtual', seasons, ['42']));
    assert.equal(career.history.length, 2);
});

// ---------------------------------------------------------------------------
// Copa KHC
// ---------------------------------------------------------------------------

const keys = n => Array.from({ length: n }, (_, i) => `t${String(i).padStart(2, '0')}`);

test('Copa: sorteio reproduzível e com todos os times (40 e 60)', () => {
    for (const n of [40, 60]) {
        const a = plain(T.drawCup(keys(n), 'semente'));
        const b = plain(T.drawCup(keys(n), 'semente'));
        assert.deepEqual(a, b, 'mesma semente = mesmo sorteio');
        assert.notDeepEqual(a, plain(T.drawCup(keys(n), 'outra')));
        const used = new Set([...a.prelim.flat(), ...a.slots.filter(s => s.team).map(s => s.team)]);
        assert.equal(used.size, n);
        assert.equal(a.slots.length, 32);
    }
});

test('Copa: classificatória (32 melhores, empate pela semana anterior) e mata-mata até o pódio', () => {
    const cfg = { qualifying: 12, bracket: 32, seed: 'teste' };
    const ids = keys(40);
    const scores = {};
    for (let w = 11; w <= 17; w++) {
        scores[w] = {};
        ids.forEach((k, i) => { scores[w][k] = 100 + ((i * 37 + w * 11) % 97); });
    }
    // empate no corte: t30 e t31 iguais na 12, t31 melhor na 11
    scores[12].t30 = scores[12].t31 = 50;
    scores[11].t30 = 10; scores[11].t31 = 20;
    const cup = T.resolveCup(cfg, ids, scores, { leg: 17, lastScored: 17 });
    assert.equal(cup.qualifying.status, 'final');
    const ranked = plain(cup.qualifying.ranked);
    assert.ok(ranked.indexOf('t31') < ranked.indexOf('t30'), 'desempate pela semana anterior');
    const qualified = ranked.slice(0, 32);
    const r16 = cup.rounds[0];
    assert.equal(r16.games.length, 16);
    assert.deepEqual(new Set(plain(r16.games).flatMap(g => [g.a, g.b])), new Set(qualified));
    const final = cup.rounds[cup.rounds.length - 1];
    assert.deepEqual(plain(final.games).map(g => g.label), ['Final', 'Disputa do 3º lugar']);
    assert.equal(new Set(plain(cup.podium)).size, 4, 'pódio com 4 times diferentes');
    // vencedor de cada jogo = maior pontuação da semana
    plain(cup.rounds).forEach(r => r.games.forEach(g => {
        if (g.pa !== g.pb) assert.equal(g.winner, g.pa > g.pb ? 'a' : 'b');
    }));
});

test('Copa: antes da classificatória fechar não há chave', () => {
    const cup = T.resolveCup({ qualifying: 12, bracket: 32, seed: 's' }, keys(40), {}, { leg: 12, lastScored: 11 });
    assert.equal(cup.qualifying.status, 'live');
    assert.equal(cup.rounds.length, 0);
    assert.equal(cup.podium, null);
});

// ---------------------------------------------------------------------------
// Chances (Monte Carlo)
// ---------------------------------------------------------------------------

test('Chances: mesma semente = mesmo resultado; soma das chances = vagas', () => {
    const rosterIds = Array.from({ length: 10 }, (_, i) => i + 1);
    const weeks = 14, scored = 6;
    const scores = Array.from({ length: scored }, (_, w) => Object.fromEntries(rosterIds.map(r => [r, 90 + ((r * 13 + w * 7) % 60)])));
    const pairs = Array.from({ length: weeks }, (_, w) => [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]].map(([a, b]) => [((a + w) % 10) + 1, ((b + w) % 10) + 1]));
    const { teams, schedule } = T.buildOddsInput(rosterIds, scores, pairs, scored);
    const run = () => plain(T.simulateOdds({ teams, schedule, spots: 6, relegate: 3, seed: T.seedFrom('liga|6') }));
    const a = run(), b = run();
    assert.deepEqual(a, b);
    const sumPlayoffs = Object.values(a).reduce((s, o) => s + o.playoffs, 0);
    const sumReleg = Object.values(a).reduce((s, o) => s + o.releg, 0);
    assert.ok(Math.abs(sumPlayoffs - 6) < 1e-6, `playoffs somam ${sumPlayoffs}`);
    assert.ok(Math.abs(sumReleg - 3) < 1e-6, `queda soma ${sumReleg}`);
});

// ---------------------------------------------------------------------------
// Copa KHC · formato Champions
// ---------------------------------------------------------------------------

const uclTeams = divs => divs.flatMap(t => Array.from({ length: 10 }, (_, i) => ({ key: `${t}:${i}`, tier: t })));
const UCL_KO = { playoff: [9, 10], r16: [11, 12], qf: [13, 14], sf: [15, 16], final: [17] };

for (const [label, divs, pots, perPot] of [
    ['40 times, 2 potes', ['serie-a', 'serie-b', 'serie-c', 'serie-d'], [['serie-a', 'serie-b'], ['serie-c', 'serie-d']], 3],
    ['60 times, 3 potes', ['serie-a', 'serie-b', 'serie-c', 'serie-d', 'serie-e', 'serie-f'], [['serie-a', 'serie-b'], ['serie-c', 'serie-d'], ['serie-e', 'serie-f']], 2]
]) {
    test(`Champions: sorteio da fase de liga (${label})`, () => {
        const teams = uclTeams(divs);
        const tierOf = Object.fromEntries(teams.map(t => [t.key, t.tier]));
        const potOf = k => pots.findIndex(p => p.includes(tierOf[k]));
        const weeks = plain(T.drawUclLeague(teams, { pots, perPot, seed: 's' }));
        assert.deepEqual(weeks, plain(T.drawUclLeague(teams, { pots, perPot, seed: 's' })), 'reproduzível');
        assert.equal(weeks.length, pots.length * perPot);
        const opp = {};
        weeks.forEach(week => {
            const seen = new Set(week.flat());
            assert.equal(seen.size, teams.length, 'todos jogam toda semana, uma vez');
            week.forEach(([a, b]) => {
                assert.notEqual(tierOf[a], tierOf[b], 'nunca a própria divisão');
                (opp[a] = opp[a] || []).push(b);
                (opp[b] = opp[b] || []).push(a);
            });
        });
        teams.forEach(t => {
            assert.equal(new Set(opp[t.key]).size, opp[t.key].length, 'sem repetir adversário');
            pots.forEach((_, i) => assert.equal(opp[t.key].filter(o => potOf(o) === i).length, perPot, 'cota por pote'));
        });
    });
}

test('Champions: tabela, playoff 9×24…16×17, chave pela posição e pódio', () => {
    const divs = ['serie-a', 'serie-b', 'serie-c', 'serie-d'];
    const teams = uclTeams(divs);
    const cfg = { pots: [['serie-a', 'serie-b'], ['serie-c', 'serie-d']], perPot: 3, seed: 's', leagueWeeks: [3, 4, 5, 6, 7, 8], knockout: UCL_KO };
    // força: quanto menor o índice, mais pontos (resultado previsível)
    const strength = Object.fromEntries(teams.map((t, i) => [t.key, 200 - i * 3]));
    const scores = {};
    for (let w = 3; w <= 17; w++) scores[w] = Object.fromEntries(teams.map(t => [t.key, strength[t.key] + (w % 3)]));
    const cup = plain(T.resolveUcl(cfg, teams, scores, { leg: 17, lastScored: 17 }));
    assert.equal(cup.leagueStatus, 'final');
    assert.equal(cup.table.length, 40);
    cup.table.forEach(r => assert.equal(r.j, 6));
    const seeds = cup.table.map(r => r.key);
    const playoff = cup.rounds.find(r => r.key === 'playoff');
    assert.deepEqual(playoff.games.map(g => [g.a, g.b]), Array.from({ length: 8 }, (_, i) => [seeds[8 + i], seeds[23 - i]]));
    const r16 = cup.rounds.find(r => r.key === 'r16');
    assert.deepEqual(r16.games.map(g => g.a), [1, 8, 4, 5, 2, 7, 3, 6].map(s => seeds[s - 1]));
    // 1º e 2º em lados opostos: só podem se cruzar na final
    const sf = cup.rounds.find(r => r.key === 'sf');
    assert.equal(sf.games[0].a, seeds[0]);
    assert.equal(sf.games[1].a, seeds[1]);
    assert.equal(new Set(cup.podium).size, 4);
    assert.equal(cup.podium[0], seeds[0], 'o mais forte vence');
    // empate no agregado: melhor posição na fase de liga
    const g = cup.rounds.flatMap(r => r.games).find(x => x.ta === x.tb && x.winner);
    if (g) {
        const pos = k => seeds.indexOf(k);
        assert.equal(g.winner, pos(g.a) < pos(g.b) ? 'a' : 'b');
    }
});

// ---------------------------------------------------------------------------
// Temporada fechada: Rodada, Chaveamento, Copa e Champions saem dos confrontos
// gravados no data/<ano>.json (rounds), sem Sleeper
// ---------------------------------------------------------------------------

test('Confrontos gravados: mesma Champions que com os placares do Sleeper', () => {
    const teams = uclTeams(['serie-a', 'serie-b', 'serie-c', 'serie-d']);
    const tiers = ['serie-a', 'serie-b', 'serie-c', 'serie-d'];
    const rounds = {};
    tiers.forEach(t => {
        const weeks = {};
        for (let w = 1; w <= 17; w++) {
            weeks[String(w)] = teams.filter(x => x.tier === t).map((x, i) => [Number(x.key.split(':')[1]), Math.floor(i / 2) + 1, 100 + w + teams.indexOf(x) * 3]);
        }
        rounds[t] = { settings: { leg: 17, lastScored: 17, playoffStart: 15, playoffTeams: 6 }, bracket: [], weeks };
    });
    const season = { id: 2030, status: 'final', series: [], rounds };

    const got = plain(T.archivedCopaScores(season, tiers, 3, 17));
    assert.deepEqual(got.settings, { leg: 17, lastScored: 17 });
    assert.deepEqual(Object.keys(got.scores).map(Number), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
    assert.equal(got.scores[12][teams[1].key], 100 + 12 + 3);

    const live = {};
    for (let w = 3; w <= 17; w++) live[w] = Object.fromEntries(teams.map((x, i) => [x.key, 100 + w + i * 3]));
    const cfg = { pots: [['serie-a', 'serie-b'], ['serie-c', 'serie-d']], perPot: 3, seed: 's', leagueWeeks: [3, 4, 5, 6, 7, 8], knockout: UCL_KO };
    const fromFile = plain(T.resolveUcl(cfg, teams, got.scores, got.settings));
    assert.deepEqual(fromFile, plain(T.resolveUcl(cfg, teams, live, { leg: 17, lastScored: 17 })));
    assert.equal(fromFile.podium.length, 4);

    // sem confrontos, divisão faltando ou semana faltando: null (o site busca no Sleeper)
    assert.equal(T.archivedCopaScores({ id: 2025, status: 'final', series: [] }, tiers, 3, 17), null);
    assert.equal(T.archivedCopaScores(season, [...tiers, 'serie-e'], 3, 17), null);
    const partial = { ...season, rounds: { ...rounds, 'serie-b': { ...rounds['serie-b'], weeks: { ...rounds['serie-b'].weeks } } } };
    delete partial.rounds['serie-b'].weeks['16'];
    assert.equal(T.archivedCopaScores(partial, tiers, 3, 17), null);
});

test('2025 gravada: Rodada e Chaveamento saem do arquivo e batem com a classificação final', async () => {
    const season = JSON.parse(await readFile(resolve(ROOT, 'data/2025.json'), 'utf8'));
    for (const s of season.series) {
        const tier = { A: 'serie-a', B: 'serie-b' }[s.id];
        const lg = T.archivedLeague(season, tier);
        assert.ok(lg, `${tier} gravada`);
        const st = plain(T.archivedSettings(lg));
        assert.equal(st.lastScored, 17);

        // Rodada: semana 1 com todos os times, em pares
        const r1 = plain(T.archivedRound(lg, 1));
        assert.equal(r1.matchups.length, s.teams.length);
        const ids = new Set(r1.matchups.map(m => m.matchupId));
        assert.equal(ids.size, s.teams.length / 2);

        // Chaveamento: final e 3º lugar com o mesmo pódio do registro
        const br = plain(T.archivedBracket(lg, 17));
        assert.equal(br.official, true);
        const fin = br.games.find(g => g.p === 1), third = br.games.find(g => g.p === 3);
        const rid = rank => s.teams.find(t => t.rank === rank).rosterId;
        assert.deepEqual([fin.w, fin.l, third.w, third.l], [rid(1), rid(2), rid(3), rid(4)]);
        assert.deepEqual(Object.keys(br.scores).map(Number), [15, 16, 17]);
        assert.ok(br.scores[17][fin.w] > br.scores[17][fin.l], 'campeão fez mais pontos na final');
    }
});

// ---------------------------------------------------------------------------
// Perfil: rebaixamentos
// ---------------------------------------------------------------------------

test('Perfil: rebaixamento pela série do ano seguinte', () => {
    const h = [
        { season: 2025, serie: 'A' }, { season: 2026, serie: 'B' },   // caiu em 2025
        { season: 2026, serie: 'Elite' },                             // Elite não conta
        { season: 2027, serie: 'A' },                                 // subiu em 2026
        { season: 2028, serie: 'A' }                                  // ficou
    ];
    const m = plain(T.seriesMovements(h));
    assert.equal(m.relegations, 1);
    assert.equal(m.promotions, 1);
    assert.equal(m.history.find(x => x.season === 2025).relegated, true);
    assert.equal(m.history.find(x => x.season === 2026 && x.serie === 'B').promoted, true);
    // sem o ano seguinte (saiu da liga ou temporada atual), nada a marcar
    assert.equal(plain(T.seriesMovements([{ season: 2025, serie: 'A' }])).relegations, 0);
});

test('Rebaixados pela regra do ano (2025 mata-mata, 2026 tabela)', () => {
    const file = JSON.parse(readFileSync(resolve(ROOT, 'data/2025.json'), 'utf8'));
    const a = file.series.find(s => s.id === 'A');
    // losers_bracket real da Série A 2025 (Sleeper): quem perde na 1ª rodada avança e cai
    const losers = [{ m: 1, r: 1, l: 1, w: 3, t1: 1, t2: 3 }, { m: 2, r: 1, l: 8, w: 7, t1: 8, t2: 7 },
        { m: 3, p: 1, r: 2, l: 7, w: 3, t1: 3, t2: 7 }, { m: 4, p: 3, r: 2, l: 8, w: 1, t1: 1, t2: 8 }];
    const down = plain(T.relegatedRosters(T.KHC_CONFIG['2025'].rules, a.teams, losers)).sort();
    assert.deepEqual(down, [3, 7], 'Gumagol971 e BigFieldMS');
    assert.deepEqual(a.teams.filter(t => t.relegated).map(t => t.rosterId).sort(), down, 'arquivo de 2025 marca os mesmos');
    // 2026+: os 3 últimos da classificação
    const teams = Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, rosterId: 100 + i }));
    assert.deepEqual(plain(T.relegatedRosters(T.KHC_CONFIG['2026'].rules, teams)), [107, 108, 109]);
});

test('Perfil: sem o ano seguinte vale o rebaixamento gravado; Champions fica fora dos totais', () => {
    const season = { id: 2030, status: 'final', series: [
        { id: 'A', name: 'Série A', teams: [{ rank: 9, user: 'x', userId: '1', team: 'X', w: 4, l: 10, pts: 1500, relegated: true }] },
        { id: 'Copa', name: 'Champions KHC', kind: 'cup', teams: [{ rank: 1, user: 'x', userId: '1', team: 'X', trophy: 'gold' }] }
    ] };
    const c = plain(T.careerForUser('x', [season], ['1']));
    assert.equal(c.history.find(h => h.serie === 'A').relegated, true);
    assert.equal(c.history.find(h => h.serie === 'Copa').cup, true);
    assert.equal(c.totalPts, 1500);
    assert.equal(c.trophies.gold, 1);
    assert.equal(plain(T.seriesMovements(c.history)).relegations, 1);
    // no ano seguinte ficou na mesma divisão (abriu vaga): não caiu de fato
    const stay = plain(T.seriesMovements([...c.history, { season: 2031, serie: 'A' }]));
    assert.equal(stay.relegations, 0);
    assert.ok(!stay.history.some(h => h.relegated));
    // caiu mesmo: conta uma vez só
    assert.equal(plain(T.seriesMovements([...c.history, { season: 2031, serie: 'B' }])).relegations, 1);
});

// ---------------------------------------------------------------------------
// Playoffs: semana encerrada e o Sleeper ainda sem vencedor no chaveamento
// ---------------------------------------------------------------------------

test('Chaveamento: placar final define quem avança até o Sleeper marcar', () => {
    const g = (m, r, t1, t2, x = {}) => ({ m, r, p: null, t1, t2, w: null, l: null, t1_from: null, t2_from: null, ...x });
    const games = [g(1, 1, 9, 10), g(2, 1, 6, 1),
        g(3, 2, 5, null, { t2_from: { w: 1 } }), g(4, 2, 8, null, { t2_from: { w: 2 } }),
        g(5, 2, null, null, { p: 5, t1_from: { l: 1 }, t2_from: { l: 2 } })];
    const scores = { 15: { 9: 120, 10: 90, 6: 80, 1: 81 }, 16: { 5: 10, 9: 20 } };
    const by = (st, gs = games, sc = scores) => Object.fromEntries(plain(T.fillBracketWinners(gs, sc, st)).map(x => [x.m, x]));
    const out = by({ playoffStart: 15, lastScored: 15 });
    assert.deepEqual([out[1].w, out[1].l, out[2].w, out[2].l], [9, 10, 1, 6]);
    assert.deepEqual([out[3].t2, out[4].t2, out[5].t1, out[5].t2], [9, 1, 10, 6]);
    assert.equal(out[3].w, null, 'semana 16 ao vivo não tem vencedor');
    assert.equal(games[0].w, null, 'não altera a entrada');
    // semana ainda em andamento: nada muda
    assert.equal(by({ playoffStart: 15, lastScored: 14 })[1].w, null);
    // o que o Sleeper marcou vale; empate fica em aberto
    assert.equal(by({ playoffStart: 15, lastScored: 15 }, [{ ...games[0], w: 10, l: 9 }])[1].w, 10);
    assert.equal(by({ playoffStart: 15, lastScored: 15 }, [games[0]], { 15: { 9: 90, 10: 90 } })[1].w, null);
});

test('Chaveamento de 2025: só com os placares, dá os mesmos vencedores do Sleeper', () => {
    const season = JSON.parse(readFileSync(resolve(ROOT, 'data/2025.json'), 'utf8'));
    for (const tier of ['serie-a', 'serie-b']) {
        const br = plain(T.archivedBracket(T.archivedLeague(season, tier), 17));
        const blank = br.games.map(g => ({ ...g, w: null, l: null, t1: g.t1_from ? null : g.t1, t2: g.t2_from ? null : g.t2 }));
        assert.deepEqual(plain(T.fillBracketWinners(blank, br.scores, br.settings)), br.games);
    }
});

// ---------------------------------------------------------------------------
// Guilhotina
// ---------------------------------------------------------------------------

test('Guilhotina: cortes por semana e classificação com final entre finalistas', () => {
    const rule = T.KHC_CONFIG['2026'].leagues.find(l => l.tier === 'guilhotina').guillotine;
    assert.deepEqual([1, 13, 14, 16, 17].map(w => T.guillotineCuts(rule, w)), [1, 1, 2, 2, 0]);
    assert.equal(T.guillotineCuts(undefined, 15), 1);
    const rows = [{ rosterId: 1, pts: 900, eliminated: 5 }, { rosterId: 2, pts: 2000, eliminated: 0 },
        { rosterId: 3, pts: 1900, eliminated: 0 }, { rosterId: 4, pts: 1950, eliminated: 0 }, { rosterId: 5, pts: 1700, eliminated: 16 }];
    const got = plain(T.guillotineRanking(rows, 17, { 2: 100, 3: 150, 4: 90 })).map(r => [r.rosterId, r.cut]);
    assert.deepEqual(got, [[3, 0], [2, 17], [4, 17], [5, 16], [1, 5]]);
    assert.throws(() => T.guillotineRanking(rows, 17, {}), /sem vencedor/);
    // um só vivo: não precisa dos pontos da final
    const one = rows.map(r => (r.rosterId === 2 || r.rosterId === 4 ? { ...r, eliminated: 15 } : r));
    assert.deepEqual(plain(T.guillotineRanking(one, 17)).map(r => r.rosterId), [3, 5, 2, 4, 1]);
});

// O encerramento roda uma vez por ano: um nome esquecido na lista só
// apareceria na hora de fechar a temporada.
test('Encerramento: o script importa todas as contas do site que usa', async () => {
    const src = await readFile(resolve(ROOT, 'scripts/derive-season.mjs'), 'utf8');
    const site = (await readFile(resolve(ROOT, 'js/config.js'), 'utf8')) + (await readFile(resolve(ROOT, 'js/derivations.js'), 'utf8'));
    const code = src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '').replace(/^vm\.runInContext[\s\S]*?ctx\);$/m, '');
    const imported = code.match(/const \{([^}]+)\} = ctx\.__khc/)[1].split(',').map(s => s.trim());
    const own = new Set([...code.matchAll(/^\s*(?:async )?(?:function|const) (\w+)/gm)].map(m => m[1]));
    const names = [...site.matchAll(/^(?:async )?(?:function|const) (\w+)/gm)].map(m => m[1]);
    const used = names.filter(n => !own.has(n) && new RegExp(`(?<![\\w.'])${n}(?![\\w'])`).test(code));
    assert.deepEqual(used.filter(n => !imported.includes(n)), []);
    assert.ok(used.includes('relegatedRosters'));
    imported.forEach(n => assert.ok(src.includes(`__khc = {`) && src.split('__khc = {')[1].split('}')[0].includes(n), `${n} exportado`));
});

test('Guilhotina 2026: 8 vivos depois da rodada 14 viram 4 finalistas na semana 17', () => {
    const rule = T.KHC_CONFIG['2026'].leagues.find(l => l.tier === 'guilhotina').guillotine;
    let alive = 8;
    for (let w = 15; w < rule.finalWeek; w++) alive -= T.guillotineCuts(rule, w);
    assert.equal(alive, 4);
});

test('Liga encerrada no Sleeper: ordem final do campeão ao último', () => {
    // Elite 2026 real: LucioWagner (1) campeão sobre o 2, 3º lugar do 5 sobre o 8
    const games = [{ m: 1, r: 1, w: 2, l: 8 }, { m: 2, r: 1, w: 1, l: 5 }, { m: 3, r: 2, p: 1, w: 1, l: 2 }, { m: 4, r: 2, p: 3, w: 5, l: 8 }];
    assert.deepEqual(plain(T.finalOrderOf([8, 1, 5, 2, 7, 3, 4, 6], games)), [1, 2, 5, 8, 7, 3, 4, 6]);
    assert.equal(T.finalOrderOf([8, 1, 5, 2], games.slice(0, 3)), null, 'sem o 3º lugar decidido');
    assert.equal(T.finalOrderOf([1, 2], null), null);
    // 2025 (com disputa do 5º lugar): igual ao arquivo do fechamento
    const season = JSON.parse(readFileSync(resolve(ROOT, 'data/2025.json'), 'utf8'));
    season.series.forEach(s => {
        const table = s.teams.slice().sort((a, b) => (b.w - a.w) || (b.pts - a.pts)).map(t => t.rosterId);
        assert.deepEqual(plain(T.finalOrderOf(table, season.rounds[{ A: 'serie-a', B: 'serie-b' }[s.id]].bracket)), s.teams.map(t => t.rosterId));
    });
});
