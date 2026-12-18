// main.js — campaign orchestration: screens, saving, shot states, event animation.
import { makeCard, SUIT_KEYS } from './cards-data.js';
import { makeRng } from './deck-builder.js';
import { createBattle, playCard, endTurn, canPlay } from './battle-engine.js';
import { emptyMods, draftChoices, TOTAL_NIGHTS, BOONS } from './campaign-nights.js';
import { findBestPlay } from './hint-search.js';
import { chooseIntent } from './rival-ai.js';
import { battleHtml, titleHtml, draftHtml, victoryHtml, defeatHtml, overlayHtml } from './table-render.js';
import { bindInput } from './input-controls.js';
import { startWeather, floatText, shake } from './animations.js';
import { sfx, toggleMute, isMuted } from './sound-synth.js';

const SAVE_KEY = 'stormlight-keeper-save-v1';
const freshCampaign = () => ({ night: 1, hp: 60, maxHp: 60, mods: emptyMods(), boons: [],
  stats: { counters: 0, chains: 0, pairs: 0, trios: 0, cardsPlayed: 0, damageDealt: 0 }, seed: 20261218 });
const app = { screen: 'title', campaign: freshCampaign(), battle: null, selected: null,
  hint: null, draft: [], paused: false, help: false, muted: false,
  previewCards: SUIT_KEYS.map((s, i) => makeCard(s, 12 - i * 2, 9000 + i)) };

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(app.campaign)); } catch {} }
function load() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) app.campaign = { ...freshCampaign(), ...JSON.parse(raw) }; } catch {}
}
function render() {
  const el = document.getElementById('app');
  el.innerHTML = (app.screen === 'battle' ? battleHtml(app)
    : app.screen === 'draft' ? draftHtml(app)
    : app.screen === 'victory' ? victoryHtml(app)
    : app.screen === 'defeat' ? defeatHtml(app)
    : titleHtml(app)) + overlayHtml(app);
}
function startNight() {
  const c = app.campaign;
  app.battle = createBattle({ night: c.night, mods: c.mods, playerHp: c.hp, playerMaxHp: c.maxHp, seed: c.seed + c.night * 131 });
  app.screen = 'battle'; app.selected = null; app.hint = null; app.paused = false; app.help = false;
  sfx.thunder(); render();
}
function foldStats() {
  const a = app.campaign.stats, b = app.battle.stats;
  for (const k of Object.keys(a)) a[k] += b[k] || 0;
}
function afterBattleCheck() {
  const s = app.battle, c = app.campaign;
  if (s.phase === 'won') {
    foldStats(); sfx.win();
    c.hp = Math.min(c.maxHp, s.player.hp + (c.mods.healNight || 0));
    if (c.night >= TOTAL_NIGHTS) { app.screen = 'victory'; }
    else {
      c.night += 1;
      app.draft = draftChoices(makeRng(c.seed + c.night * 977), c.boons);
      app.screen = 'draft';
    }
    save(); render(); return true;
  }
  if (s.phase === 'lost') { foldStats(); sfx.lose(); app.screen = 'defeat'; save(); render(); return true; }
  return false;
}
function animateEvents(events) {
  const table = document.getElementById('table');
  for (const ev of events) {
    if (ev.type === 'attack' || ev.type === 'face') {
      sfx.hit(); if (ev.counter) sfx.counter();
      if (table) { shake(table); floatText(table, `-${ev.dmg}${ev.counter ? ' ×2!' : ''}`, ev.side === 'player' ? '' : 'bad'); }
    }
    if (ev.type === 'surge' && table) { shake(table); floatText(table, `SURGE -${ev.dmg}`, 'bad'); }
    if (ev.type === 'death' && table) floatText(table, '💀 swept away', 'good');
  }
}
const actions = {
  start: () => { sfx.click(); startNight(); },
  new: () => { app.campaign = freshCampaign(); save(); sfx.click(); app.screen = 'title'; render(); },
  help: () => { app.help = true; render(); },
  pause: () => { if (app.screen === 'battle') { app.paused = !app.paused; app.help = false; render(); } },
  resume: () => { app.paused = false; app.help = false; render(); },
  title: () => { app.paused = false; app.help = false; app.screen = 'title'; render(); },
  restart: () => { app.campaign.hp = app.campaign.maxHp; startNight(); },
  retry: () => { app.campaign.hp = app.campaign.maxHp; save(); startNight(); },
  mute: () => { app.muted = toggleMute(); render(); },
  select: (i) => {
    if (app.screen !== 'battle' || !app.battle.player.hand[i]) return;
    app.selected = app.selected === i ? null : i; sfx.click(); render();
  },
  playToLane: (lane) => {
    if (app.selected === null || app.screen !== 'battle') return;
    const events = playCard(app.battle, app.selected, lane);
    if (events[0]?.type === 'denied') { sfx.click(); return; }
    sfx.play(); app.selected = null; app.hint = null; render(); animateEvents(events);
  },
  playSelected: () => {
    if (app.selected === null) return;
    const lane = [0, 1, 2].find((l) => canPlay(app.battle, app.selected, l));
    if (lane !== undefined) actions.playToLane(lane);
  },
  hint: () => {
    if (app.screen !== 'battle') return;
    app.hint = findBestPlay(app.battle);
    if (app.hint) app.selected = app.hint.handIndex;
    sfx.draw(); render();
  },
  end: () => {
    if (app.screen !== 'battle' || app.battle.phase !== 'play') return;
    app.selected = null; app.hint = null;
    const events = endTurn(app.battle);
    render(); animateEvents(events);
    setTimeout(() => { if (!afterBattleCheck()) render(); }, 650);
  },
  takeBoon: (i) => {
    const boon = app.draft[i]; if (!boon) return;
    const c = app.campaign;
    boon.apply(c.mods, c); c.boons.push(boon.id); c.hp = Math.min(c.maxHp, c.hp);
    sfx.win(); save(); startNight();
  },
};

// Deterministic screenshot states (?shot=cover|title|draft|victory) — rich, still frames.
function setupShot(kind) {
  document.body.classList.add('shot');
  const c = app.campaign;
  if (kind === 'title') { c.night = 4; c.boons = ['hull', 'chain', 'atk-lantern']; app.screen = 'title'; }
  else if (kind === 'draft') {
    c.night = 5; c.hp = 47; c.boons = ['hull', 'chain'];
    app.draft = [BOONS.find((b) => b.id === 'lens'), BOONS.find((b) => b.id === 'lamp'), BOONS.find((b) => b.id === 'atk-wave')];
    app.screen = 'draft';
  } else if (kind === 'victory') {
    c.hp = 38; c.boons = ['hull', 'chain', 'lens', 'lamp', 'twins'];
    c.stats = { counters: 23, chains: 14, pairs: 9, trios: 3, cardsPlayed: 61, damageDealt: 412 };
    app.screen = 'victory';
  } else { // cover: mid-battle, everything on the table
    c.night = 4; c.hp = 44; c.maxHp = 72; c.mods = { ...emptyMods(), shield: 6, suitAtk: { lantern: 2 } };
    c.boons = ['hull', 'atk-lantern'];
    app.battle = createBattle({ night: 4, mods: c.mods, playerHp: 44, playerMaxHp: 72, seed: 424242 });
    const s = app.battle;
    const put = (side, lane, suit, rank, buff = 0, hpLoss = 0) => {
      const card = makeCard(suit, rank, 8000 + lane * 10 + (side === 'rival' ? 5 : 0));
      card.buff = buff; card.hp -= hpLoss; s[side].board[lane] = card;
    };
    put('rival', 0, 'gale', 9); put('rival', 1, 'wave', 11, 0, 5);
    s.rival.hand = [makeCard('reef', 10, 8201), makeCard('gale', 5, 8202), makeCard('wave', 7, 8203),
      makeCard('lantern', 4, 8204), makeCard('reef', 3, 8205)];
    put('player', 0, 'lantern', 10, 4); put('player', 1, 'gale', 8, 2, 3);
    s.player.hand = [makeCard('wave', 12, 8101), makeCard('lantern', 6, 8102), makeCard('lantern', 6, 8103),
      makeCard('reef', 9, 8104), makeCard('gale', 4, 8105), makeCard('wave', 3, 8106)];
    s.player.energy = 5; s.player.maxEnergy = 7; s.turn = 6;
    s.rival.hp = 31; s.chain = 1; s.lastSuit = 'lantern'; s.ranksPlayed = { 6: 1 };
    s.rival.intent = chooseIntent(s);
    s.log = ['Night 4: Harbour of Teeth.', '⛓ Chain x2 (lantern) +2 ATK',
      'Tempest of Lantern hits Leviathan of Gale for 28 (COUNTER ×2!).',
      s.rival.intent.readText];
    app.hint = findBestPlay(s);
    app.selected = app.hint?.handIndex ?? 0;
    app.screen = 'battle';
  }
  render();
}

load();
const shot = new URLSearchParams(location.search).get('shot');
startWeather(document.getElementById('weather'), { still: Boolean(shot) });
bindInput(app, actions);
if (shot) setupShot(shot); else render();
