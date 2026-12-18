// rival-ai.js — readable, counterable rival intent. The storm reads your hand:
// it braces the suit that counters your most common suit, and shows its card.
import { SUITS, suitThatBeats, isCounter } from './cards-data.js';

export function dominantSuit(cards) {
  const counts = {};
  for (const c of cards) if (c) counts[c.suit] = (counts[c.suit] || 0) + 1;
  let best = null, n = 0;
  for (const [s, c] of Object.entries(counts)) if (c > n) { best = s; n = c; }
  return best;
}

// Choose the rival's next play from its hand and telegraph it as intent.
export function chooseIntent(state) {
  const { rival, player } = state;
  const readSuit = dominantSuit([...player.hand, ...player.board]);
  const braceSuit = readSuit ? suitThatBeats(readSuit) : rival.bias;
  const readText = readSuit
    ? `Storm reads your hand: mostly ${SUITS[readSuit].name} — it braces ${SUITS[braceSuit].name} (${SUITS[braceSuit].shape} ×2 vs ${SUITS[readSuit].shape}).`
    : 'The storm is watching…';
  if (!rival.hand.length) return { kind: 'wait', readText, braceSuit, readSuit };
  // Prefer a brace-suit card, then the strongest card.
  const sorted = [...rival.hand].sort((a, b) =>
    ((b.suit === braceSuit) - (a.suit === braceSuit)) || (b.rank - a.rank));
  const card = sorted[0];
  const emptyLanes = [0, 1, 2].filter((l) => !rival.board[l]);
  if (!emptyLanes.length) {
    return { kind: 'surge', card, lane: -1, readText, braceSuit, readSuit,
      label: `Storm Surge: ${card.rank} damage straight to you!` };
  }
  // Lane where it counters your board card, else opposite your weakest, else first empty.
  let lane = emptyLanes.find((l) => player.board[l] && isCounter(card.suit, player.board[l].suit));
  if (lane === undefined) {
    lane = emptyLanes.sort((a, b) =>
      ((player.board[a]?.hp ?? 99) - (player.board[b]?.hp ?? 99)))[0];
  }
  return { kind: 'play', card, lane, readText, braceSuit, readSuit,
    label: `Next: plays ${card.name} (${card.rank}⚔) to lane ${lane + 1}` };
}
