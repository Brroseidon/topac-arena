import { TOURNAMENTS, RIVALS } from '../data/story.js';

export function createBracket(trnId) {
  const trn = TOURNAMENTS.find(t => t.id === trnId) || TOURNAMENTS[0];
  const p = [...trn.participants];
  return {
    id: trn.id,
    name: trn.name,
    arena: trn.arena,
    reward: trn.reward,
    qf: [
      { a: p[0], b: p[1], winner: null },
      { a: p[2], b: p[3], winner: null },
      { a: p[4], b: p[5], winner: null },
      { a: p[6], b: p[7], winner: null },
    ],
    sf: [
      { a: null, b: null, winner: null },
      { a: null, b: null, winner: null },
    ],
    final: [{ a: null, b: null, winner: null }],
    champion: null,
  };
}

export function getPlayerNextMatch(bracket) {
  for (const m of bracket.qf) {
    if (!m.winner && (m.a === 'PLAYER' || m.b === 'PLAYER')) return { round: 'qf', match: m, oppId: m.a === 'PLAYER' ? m.b : m.a };
  }
  for (const m of bracket.sf) {
    if (!m.winner && (m.a === 'PLAYER' || m.b === 'PLAYER')) return { round: 'sf', match: m, oppId: m.a === 'PLAYER' ? m.b : m.a };
  }
  const f = bracket.final[0];
  if (!f.winner && (f.a === 'PLAYER' || f.b === 'PLAYER')) return { round: 'final', match: f, oppId: f.a === 'PLAYER' ? f.b : f.a };
  return null;
}

export function resolveBracketResult(bracket, round, playerWon) {
  const list = bracket[round];
  const pm = list.find(m => !m.winner && (m.a === 'PLAYER' || m.b === 'PLAYER'));
  if (!pm) return;
  pm.winner = playerWon ? 'PLAYER' : (pm.a === 'PLAYER' ? pm.b : pm.a);

  // Simulate remaining NPC matches in the same round
  for (const m of list) {
    if (!m.winner && m.a && m.b) {
      m.winner = Math.random() > 0.5 ? m.a : m.b;
    }
  }

  // Advance winners
  if (round === 'qf') {
    bracket.sf[0].a = bracket.qf[0].winner;
    bracket.sf[0].b = bracket.qf[1].winner;
    bracket.sf[1].a = bracket.qf[2].winner;
    bracket.sf[1].b = bracket.qf[3].winner;
  } else if (round === 'sf') {
    bracket.final[0].a = bracket.sf[0].winner;
    bracket.final[0].b = bracket.sf[1].winner;
  } else if (round === 'final') {
    bracket.champion = bracket.final[0].winner;
  }
}

export function getParticipantName(id, playerName) {
  if (!id) return '—';
  if (id === 'PLAYER') return playerName || 'Sen';
  return RIVALS[id]?.name || id;
}
