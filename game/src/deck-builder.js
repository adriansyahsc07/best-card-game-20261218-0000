// deck-builder.js — seeded RNG, shuffling, and deck construction for both sides.
import { ALL_CARD_DEFS, SUIT_KEYS, makeCard } from './cards-data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
let nextId = 1;
// Player deck: the full 48-card set, shuffled.
export function buildPlayerDeck(rng) {
  return shuffle(ALL_CARD_DEFS.map((d) => makeCard(d.suit, d.rank, nextId++)), rng);
}
// Rival deck: 40 cards biased toward the rival's suit, ranks scale with the night.
export function buildRivalDeck(rng, biasSuit, night) {
  const defs = [];
  for (let i = 0; i < 40; i++) {
    const suit = rng() < 0.45 ? biasSuit : SUIT_KEYS[Math.floor(rng() * 4)];
    const rank = Math.min(12, 1 + Math.floor(rng() * (6 + night)));
    defs.push(makeCard(suit, rank, nextId++));
  }
  return shuffle(defs, rng);
}
export function drawCards(side, count) {
  const drawn = [];
  for (let i = 0; i < count && side.deck.length; i++) {
    const c = side.deck.pop();
    side.hand.push(c); drawn.push(c);
  }
  return drawn;
}
