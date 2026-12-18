// combo-rules.js — the two combo axes: suit-chain and rank pair/trio, plus counter damage.
import { isCounter } from './cards-data.js';

// Damage an attacker deals to a defender card (x2 on a suit counter).
export function attackDamage(attacker, defender) {
  const base = attacker.atk + (attacker.buff || 0);
  return isCounter(attacker.suit, defender.suit) ? base * 2 : base;
}
export function faceDamage(attacker) { return attacker.atk + (attacker.buff || 0); }

// Called when a card is played. Mutates state.chain / state.ranksPlayed and
// returns { buff, notes[] } — chain: same suit as previous card this turn
// stacks +chainPower ATK per link; pair: 2nd card of a rank this turn;
// trio: 3rd card of a rank this turn (bigger buff + heal).
export function comboOnPlay(state, card, mods) {
  const notes = [];
  let buff = 0;
  if (state.lastSuit === card.suit) {
    state.chain += 1;
    buff += state.chain * (1 + (mods.chainPower || 0));
    notes.push(`⛓ Chain x${state.chain + 1} (${card.suit}) +${buff} ATK`);
    state.stats.chains += 1;
  } else {
    state.chain = 0;
  }
  state.lastSuit = card.suit;
  const onBoard = state.player.board.filter((c) => c && c.rank === card.rank).length;
  const seen = Math.max(state.ranksPlayed[card.rank] || 0, onBoard) + 1;
  state.ranksPlayed[card.rank] = seen;
  if (seen === 2) {
    const b = 3 + (mods.pairPower || 0);
    buff += b; notes.push(`✦ PAIR of ${card.rank}s +${b} ATK`);
    state.stats.pairs += 1;
  } else if (seen === 3) {
    const b = 6 + (mods.pairPower || 0);
    buff += b; notes.push(`✦✦ TRIO of ${card.rank}s +${b} ATK, heal 4`);
    state.stats.trios += 1;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
  }
  return { buff, notes };
}
export function resetTurnCombos(state) {
  state.chain = 0; state.lastSuit = null; state.ranksPlayed = {};
}
