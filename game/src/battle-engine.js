// battle-engine.js — pure battle rules (no DOM): turns, lanes, attacks, win/loss.
// The UI renders state and animates the event list each action returns.
import { SUITS, isCounter } from './cards-data.js';
import { makeRng, buildPlayerDeck, buildRivalDeck, drawCards } from './deck-builder.js';
import { attackDamage, faceDamage, comboOnPlay, resetTurnCombos } from './combo-rules.js';
import { chooseIntent } from './rival-ai.js';
import { nightConfig, emptyMods } from './campaign-nights.js';

export const LANES = 3;
export const cardCost = (state, card) =>
  Math.max(0, card.cost - (state.mods.discount[card.suit] || 0));

export function createBattle({ night = 1, mods = emptyMods(), playerHp = 60, playerMaxHp = 60, seed = 1 } = {}) {
  const cfg = nightConfig(night);
  const rng = makeRng(seed * 7919 + night * 104729);
  const state = {
    night, cfg, mods, rng, turn: 1, phase: 'play',
    chain: 0, lastSuit: null, ranksPlayed: {}, shieldLeft: mods.shield || 0,
    stats: { counters: 0, chains: 0, pairs: 0, trios: 0, cardsPlayed: 0, damageDealt: 0 },
    log: [`Night ${night}: ${cfg.label}. ${cfg.rival.name} approaches.`],
    player: { hp: playerHp, maxHp: playerMaxHp, energy: 0, maxEnergy: 3,
      hand: [], deck: buildPlayerDeck(rng), discard: [], board: [null, null, null] },
    rival: { name: cfg.rival.name, title: cfg.rival.title, face: cfg.rival.face, bias: cfg.rival.bias,
      hp: cfg.rivalHp, maxHp: cfg.rivalHp, hand: [],
      deck: buildRivalDeck(rng, cfg.rival.bias, night).map((c) => { c.buff = Math.floor((night - 1) / 2); c.hp += night - 1; c.maxHp += night - 1; return c; }),
      discard: [], board: [null, null, null], intent: null },
  };
  drawCards(state.player, 5);
  drawCards(state.rival, 5);
  startPlayerTurn(state, true);
  state.rival.intent = chooseIntent(state);
  return state;
}

export function startPlayerTurn(state, first = false) {
  const p = state.player;
  p.maxEnergy = Math.min(8, 2 + state.turn + (state.mods.energy || 0));
  p.energy = p.maxEnergy;
  if (!first) drawCards(p, 1 + (state.mods.draw || 0));
  resetTurnCombos(state);
}

export function canPlay(state, handIndex, lane) {
  const card = state.player.hand[handIndex];
  return state.phase === 'play' && card && !state.player.board[lane] &&
    cardCost(state, card) <= state.player.energy;
}

// Play a hand card into a lane. Returns events for animation/log.
export function playCard(state, handIndex, lane) {
  if (!canPlay(state, handIndex, lane)) return [{ type: 'denied' }];
  const p = state.player;
  const [card] = p.hand.splice(handIndex, 1);
  p.energy -= cardCost(state, card);
  card.buff = (card.buff || 0) + (state.mods.suitAtk[card.suit] || 0);
  const combo = comboOnPlay(state, card, state.mods);
  card.buff += combo.buff;
  p.board[lane] = card;
  state.stats.cardsPlayed += 1;
  const events = [{ type: 'play', side: 'player', lane, card, notes: combo.notes }];
  for (const n of combo.notes) state.log.push(n);
  state.log.push(`You play ${card.name} (${card.atk + card.buff}⚔) to lane ${lane + 1}.`);
  return events;
}

function boardAttacks(state, attackerSide, defenderSide, events) {
  const atk = state[attackerSide], def = state[defenderSide];
  for (let lane = 0; lane < LANES; lane++) {
    const card = atk.board[lane];
    if (!card || state.phase !== 'play') continue;
    const target = def.board[lane];
    if (target) {
      const dmg = attackDamage(card, target);
      const counter = isCounter(card.suit, target.suit);
      if (counter && attackerSide === 'player') state.stats.counters += 1;
      target.hp -= dmg;
      if (attackerSide === 'player') state.stats.damageDealt += dmg;
      events.push({ type: 'attack', side: attackerSide, lane, card, target, dmg, counter });
      state.log.push(`${card.name} hits ${target.name} for ${dmg}${counter ? ' (COUNTER ×2!)' : ''}.`);
      if (target.hp <= 0) {
        def.board[lane] = null; def.discard.push(target);
        events.push({ type: 'death', side: defenderSide, lane, card: target });
        state.log.push(`${target.name} is swept away.`);
      }
    } else {
      let dmg = faceDamage(card);
      if (defenderSide === 'player' && state.shieldLeft > 0) {
        const blocked = Math.min(state.shieldLeft, dmg);
        state.shieldLeft -= blocked; dmg -= blocked;
        if (blocked) state.log.push(`Breakwater blocks ${blocked}.`);
      }
      def.hp -= dmg;
      if (attackerSide === 'player') state.stats.damageDealt += dmg;
      events.push({ type: 'face', side: attackerSide, lane, card, dmg });
      state.log.push(`${card.name} strikes ${defenderSide === 'player' ? 'you' : def.name} for ${dmg}.`);
    }
    if (state.rival.hp <= 0) { state.phase = 'won'; state.log.push(`${state.rival.name} breaks apart! Night won.`); }
    if (state.player.hp <= 0) { state.phase = 'lost'; state.log.push('The lamp goes dark…'); }
  }
}

// End turn: your board attacks, the telegraphed rival intent lands, its board
// attacks back, then a fresh intent is read from your new hand.
export function endTurn(state) {
  if (state.phase !== 'play') return [];
  const events = [];
  boardAttacks(state, 'player', 'rival', events);
  if (state.phase === 'play') {
    const intent = state.rival.intent;
    if (intent && intent.kind !== 'wait') {
      const idx = state.rival.hand.indexOf(intent.card);
      if (idx >= 0) state.rival.hand.splice(idx, 1);
      if (intent.kind === 'play' && !state.rival.board[intent.lane]) {
        state.rival.board[intent.lane] = intent.card;
        events.push({ type: 'play', side: 'rival', lane: intent.lane, card: intent.card, notes: [] });
        state.log.push(`${state.rival.name} plays ${intent.card.name} to lane ${intent.lane + 1}.`);
      } else if (intent.kind === 'surge') {
        let dmg = intent.card.rank;
        if (state.shieldLeft > 0) { const b = Math.min(state.shieldLeft, dmg); state.shieldLeft -= b; dmg -= b; }
        state.player.hp -= dmg;
        state.rival.discard.push(intent.card);
        events.push({ type: 'surge', dmg, card: intent.card });
        state.log.push(`Storm Surge hits you for ${dmg}!`);
        if (state.player.hp <= 0) state.phase = 'lost';
      }
      drawCards(state.rival, 1);
    }
  }
  if (state.phase === 'play') boardAttacks(state, 'rival', 'player', events);
  if (state.phase === 'play') {
    state.turn += 1;
    startPlayerTurn(state);
    state.rival.intent = chooseIntent(state);
    state.log.push(`— Turn ${state.turn} · ${state.rival.intent.readText}`);
  }
  return events;
}
export { SUITS };
