// hint-search.js — evaluates every legal play (card x lane) and explains the best.
import { SUITS, isCounter } from './cards-data.js';
import { cardCost, LANES } from './battle-engine.js';

export function findBestPlay(state) {
  const p = state.player, r = state.rival;
  let best = null;
  p.hand.forEach((card, handIndex) => {
    const cost = cardCost(state, card);
    if (cost > p.energy) return;
    for (let lane = 0; lane < LANES; lane++) {
      if (p.board[lane]) continue;
      const target = r.board[lane];
      const atk = card.atk + (state.mods.suitAtk[card.suit] || 0);
      let score = atk - cost * 0.5;
      const reasons = [];
      if (target) {
        const dmg = isCounter(card.suit, target.suit) ? atk * 2 : atk;
        if (isCounter(card.suit, target.suit)) {
          score += atk; reasons.push(`${SUITS[card.suit].shape} counters ${SUITS[target.suit].shape} for ×2 (${dmg})`);
        }
        if (dmg >= target.hp) { score += 8; reasons.push(`kills ${target.name}`); }
        if (isCounter(target.suit, card.suit)) { score -= 4; reasons.push(`but ${target.name} counters it back`); }
      } else {
        score += atk * 0.6; reasons.push(`${atk} damage straight to ${r.name}`);
        if (atk >= r.hp) { score += 100; reasons.push('LETHAL — wins the night!'); }
      }
      if (state.lastSuit === card.suit) { score += 3; reasons.push(`extends your ${SUITS[card.suit].name} chain`); }
      if (state.ranksPlayed[card.rank] === 1) { score += 4; reasons.push(`completes a PAIR of ${card.rank}s`); }
      if (state.ranksPlayed[card.rank] === 2) { score += 7; reasons.push(`completes a TRIO of ${card.rank}s`); }
      // Blocking the telegraphed intent lane is valuable.
      if (r.intent?.kind === 'play' && r.intent.lane === lane) {
        score += 2; reasons.push('stands in the intent lane');
      }
      if (!best || score > best.score) {
        best = { handIndex, lane, card, score: Math.round(score * 10) / 10,
          reason: `Play ${card.name} → lane ${lane + 1}: ${reasons.join('; ') || 'solid body on the table'}.` };
      }
    }
  });
  return best;
}
