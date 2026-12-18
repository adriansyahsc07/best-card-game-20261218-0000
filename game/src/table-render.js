// table-render.js — renders every screen: title+campaign map, battle table
// (both hands, 3 lanes, HP/energy/combo/intent), boon draft, victory, defeat.
import { SUITS, SUIT_KEYS, GAME_TITLE, GAME_SUBTITLE, isCounter } from './cards-data.js';
import { nightConfig, TOTAL_NIGHTS } from './campaign-nights.js';
import { cardCost } from './battle-engine.js';
import { cardArtSvg, cardBackSvg } from './card-art.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hpBar = (hp, max, cls = '') =>
  `<div class="hp-bar"><div class="hp-fill ${cls}" style="width:${Math.max(0, Math.min(100, hp / max * 100))}%"></div></div>`;

export function cardHtml(card, { cls = '', cost = card.cost, counterVs = null, keyHint = '' } = {}) {
  const suit = SUITS[card.suit];
  const counter = counterVs && isCounter(card.suit, counterVs.suit);
  return `<div class="card ${cls}" style="border-color:${suit.color}" data-card-id="${card.id}">
    <div class="cost-badge" title="Energy cost">${cost}</div>
    <div class="rank-badge" style="color:${suit.dark}">${suit.shape}${card.rank}</div>
    ${counter ? '<div class="counter-badge">×2 COUNTER</div>' : ''}
    <div class="art">${cardArtSvg(card)}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="beats" style="color:${suit.dark}"><b>${suit.name}</b> beats ${SUITS[suit.beats].shape} ${SUITS[suit.beats].name}</div>
    ${card.buff ? `<div class="buff-badge">+${card.buff}⚔</div>` : ''}
    <div class="cfoot"><span class="atk">⚔ ${card.atk + (card.buff || 0)}</span>
    <span class="chp">♥ ${card.hp}</span></div>
    ${keyHint ? `<span class="key-hint">[${keyHint}]</span>` : ''}
  </div>`;
}

function laneHtml(state, side, lane, selected) {
  const card = state[side].board[lane];
  const foe = state[side === 'player' ? 'rival' : 'player'].board[lane];
  const targetable = side === 'player' && !card && selected !== null;
  const intentHere = side === 'rival' && state.rival.intent?.kind === 'play' && state.rival.intent.lane === lane;
  return `<div class="lane ${targetable ? 'targetable' : ''}" data-action="lane" data-lane="${lane}">
    <span class="lane-num">LANE ${lane + 1}${intentHere ? ' ⚠ intent' : ''}</span>
    ${card ? cardHtml(card, { cls: 'board-card', counterVs: foe })
      : `<div class="lane-empty">${side === 'player' ? (targetable ? '▶ play here ◀' : 'empty lane') : 'storm gathers…'}</div>`}
  </div>`;
}

export function battleHtml(app) {
  const s = app.battle, p = s.player, r = s.rival;
  const intent = r.intent;
  const comboParts = [];
  if (s.chain > 0) comboParts.push(`⛓ Chain <b>x${s.chain + 1}</b> (${SUITS[s.lastSuit].name}) — play another ${SUITS[s.lastSuit].name} to grow it`);
  for (const [rank, n] of Object.entries(s.ranksPlayed)) if (n >= 2) comboParts.push(`<b>${n === 2 ? 'PAIR' : 'TRIO'} of ${rank}s</b>`);
  if (s.lastSuit && s.chain === 0) comboParts.push(`Last played: ${SUITS[s.lastSuit].shape} ${SUITS[s.lastSuit].name} — repeat the suit to start a chain`);
  const comboText = comboParts.join(' · ') ||
    'Play same-suit cards in a row to <b>chain</b>; same rank twice = <b>PAIR</b>, thrice = <b>TRIO</b>.';
  return `<div class="battle">
  <div class="table" id="table">
    <div class="rival-bar">
      <div class="rival-face">${r.face}</div>
      <div><div class="rival-name">${esc(r.name)}</div><div class="rival-title">${esc(r.title)} · Night ${s.night}/${TOTAL_NIGHTS}: ${esc(s.cfg.label)}</div></div>
      <div class="hp-wrap"><div class="hp-label"><span>RIVAL HP</span><span class="hp-num">♥ ${Math.max(0, r.hp)} / ${r.maxHp}</span></div>${hpBar(r.hp, r.maxHp)}</div>
      <div class="intent-box"><b>⚠ INTENT</b><span>${intent ? esc(intent.label || 'Waiting…') : ''}</span>
        ${intent?.card ? cardHtml(intent.card, { cls: 'board-card' }).replace('board-card', 'board-card intent-card') : ''}</div>
    </div>
    <div class="rival-hand"><span class="lbl">${esc(r.name)}’s hand:</span>
      ${r.hand.map(() => `<div class="card-back">${cardBackSvg()}</div>`).join('')}
      <span class="lbl">deck ${r.deck.length} · discard ${r.discard.length}</span></div>
    <div class="board">${[0, 1, 2].map((l) => laneHtml(s, 'rival', l, app.selected)).join('')}</div>
    <div class="midline">⚔ your board attacks at end of turn · counter suit = ×2 damage ⚔</div>
    <div class="board">${[0, 1, 2].map((l) => laneHtml(s, 'player', l, app.selected)).join('')}</div>
    <div class="player-hand">
      ${p.hand.map((card, i) => {
        const cost = cardCost(s, card);
        const cls = ['hand-card', app.selected === i ? 'selected' : '',
          app.hint?.handIndex === i ? 'hinted' : '', cost > p.energy ? 'unaffordable' : ''].join(' ');
        return `<div data-action="select" data-i="${i}" style="animation-delay:${i * 60}ms">${cardHtml(card, { cls, cost, keyHint: i + 1 })}</div>`;
      }).join('') || '<div class="lane-empty">No cards — end the turn to draw.</div>'}
    </div>
  </div>
  <aside class="sidebar">
    <div class="side-title">🗼 Night ${s.night} · Turn ${s.turn}</div>
    <div><div class="hp-label"><span>YOUR HP</span><span class="hp-num">♥ ${Math.max(0, p.hp)} / ${p.maxHp}</span></div>${hpBar(p.hp, p.maxHp, 'player')}</div>
    <div>Energy <span class="energy-pips">${'◆'.repeat(p.energy)}${'◇'.repeat(Math.max(0, p.maxEnergy - p.energy))}</span> <b>${p.energy}/${p.maxEnergy}</b></div>
    <div class="counts"><span>🂠 Deck ${p.deck.length}</span><span>Discard ${p.discard.length}</span>${s.shieldLeft ? `<span>🛡 Block ${s.shieldLeft}</span>` : ''}</div>
    <div class="combo-meter"><b>COMBO</b> — ${comboText}</div>
    <div class="read-box">👁 ${intent ? esc(intent.readText) : ''}</div>
    <div class="hint-box">${app.hint ? `💡 <b>Hint:</b> ${esc(app.hint.reason)}` : '💡 Press <b>H</b> or Hint — the lamp searches every play for you.'}</div>
    <div class="side-btns">
      <button class="btn ghost" data-action="hint">💡 Hint [H]</button>
      <button class="btn ghost" data-action="pause">⏸ Pause [Esc]</button>
      <button class="btn end-turn" data-action="end">END TURN ▶ [Space]</button>
      <button class="btn ghost" data-action="mute">${app.muted ? '🔇 Unmute' : '🔊 Mute'}</button>
      <button class="btn ghost" data-action="restart">↻ Restart night</button>
    </div>
    <div class="log">${s.log.slice(-5).map(esc).join('<br>')}</div>
  </aside></div>`;
}

export function titleHtml(app) {
  const c = app.campaign;
  const nodes = Array.from({ length: TOTAL_NIGHTS }, (_, i) => {
    const cfg = nightConfig(i + 1);
    const cls = i + 1 < c.night ? 'done' : i + 1 === c.night ? 'current' : '';
    const moon = i + 1 < c.night ? '🌕' : i + 1 === c.night ? '⛈' : '🌑';
    return `<div class="night-node ${cls}"><div class="moon">${moon}</div><b>Night ${i + 1}</b>
      <span>${esc(cfg.label)}<br>${cfg.rival.face} ${esc(cfg.rival.name)}<br>♥ ${cfg.rivalHp}</span></div>`;
  }).join('');
  const wheel = SUIT_KEYS.map((k) =>
    `<span class="ws" style="border-color:${SUITS[k].color};color:${SUITS[k].color}">${SUITS[k].shape} ${SUITS[k].name}</span>`).join('<span class="arr">×2 ▶</span>') +
    '<span class="arr">×2 ▶ ●</span>';
  return `<div class="title-screen">
    <div class="game-title">🗼 ${GAME_TITLE}</div>
    <div class="game-subtitle">${GAME_SUBTITLE}</div>
    <p class="tagline">You keep the last lighthouse. Each night the storm sends a rival to snuff your lamp —
    out-play its <b>telegraphed intent</b>, chain suits, pair ranks, and survive all 7 nights.</p>
    <div class="wheel">${wheel}</div>
    <div class="campaign-map">${nodes}</div>
    <div class="title-btns">
      <button class="btn big" data-action="start">${c.night > 1 || c.boons.length ? `▶ Continue — Night ${c.night}` : '▶ Begin Night 1'}</button>
      <button class="btn big ghost" data-action="new">New campaign</button>
      <button class="btn big ghost" data-action="help">How to play</button>
    </div>
    <div class="help-box"><b>Win</b> a night by reducing the rival to 0 HP; draft 1 of 3 boons and sail on.
    <b>Lose</b> and the lamp goes dark — retry the night. Keys: <b>1–7</b> select card, <b>Enter</b> play,
    <b>Space</b> end turn, <b>H</b> hint, <b>Esc</b> pause. Mouse: click a card, then a glowing lane.</div>
  </div>`;
}

export function draftHtml(app) {
  const preview = app.previewCards.map((c) => cardHtml(c)).join('');
  return `<div class="center-screen">
    <h1>🌕 Night ${app.campaign.night - 1} survived!</h1>
    <p>The storm retreats… for now. Choose <b>1 of 3 boons</b> before Night ${app.campaign.night}.
    Your HP: ♥ ${app.campaign.hp}/${app.campaign.maxHp} · Boons held: ${app.campaign.boons.length}</p>
    <div class="draft-row">${app.draft.map((b, i) =>
      `<button class="boon-card" data-action="boon" data-i="${i}">
        <div class="bicon" ${b.suit ? `style="color:${SUITS[b.suit].color}"` : ''}>${b.icon}</div>
        <h3>${esc(b.name)}</h3><p>${esc(b.desc)}</p><p><b>Take this boon ▶</b></p></button>`).join('')}
    </div>
    <div class="preview-row">${preview}</div>
  </div>`;
}

export function victoryHtml(app) {
  const st = app.campaign.stats;
  return `<div class="center-screen">
    <h1>🏆 THE LAMP STILL BURNS!</h1>
    <p>You survived all <b>7 storm nights</b> and broke Mother Tempest. Ships steer by your light again —
    <b>campaign won</b> with ♥ ${app.campaign.hp}/${app.campaign.maxHp} to spare.</p>
    <div class="stats-row">
      <div class="stat-chip"><b>${st.cardsPlayed}</b>cards played</div>
      <div class="stat-chip"><b>${st.counters}</b>counter ×2 hits</div>
      <div class="stat-chip"><b>${st.chains + st.pairs + st.trios}</b>combos landed</div>
      <div class="stat-chip"><b>${app.campaign.boons.length}</b>boons gathered</div>
      <div class="stat-chip"><b>${st.damageDealt}</b>damage dealt</div>
    </div>
    <div class="preview-row">${app.previewCards.map((c) => cardHtml(c)).join('')}</div>
    <button class="btn big" data-action="new">▶ Play a new campaign</button>
  </div>`;
}

export function defeatHtml(app) {
  const s = app.battle;
  return `<div class="center-screen">
    <h1 class="lost">🌑 THE LAMP GOES DARK…</h1>
    <p>${esc(s.rival.name)} snuffed your light on <b>Night ${s.night}</b> (${esc(s.cfg.label)}).
    The storm wins this time — but keepers always relight.</p>
    <div class="stats-row">
      <div class="stat-chip"><b>${s.turn}</b>turns survived</div>
      <div class="stat-chip"><b>${s.stats.counters}</b>counter ×2 hits</div>
      <div class="stat-chip"><b>${s.stats.damageDealt}</b>damage dealt</div>
      <div class="stat-chip"><b>♥ ${Math.max(0, s.rival.hp)}</b>rival HP left</div>
    </div>
    <div class="title-btns">
      <button class="btn big" data-action="retry">↻ Retry Night ${s.night}</button>
      <button class="btn big ghost" data-action="title">Back to title</button>
    </div>
  </div>`;
}

export function overlayHtml(app) {
  if (!app.paused && !app.help) return '';
  return `<div class="overlay"><div class="panel">
    <h2>${app.help ? '📖 How to play' : '⏸ Paused'}</h2>
    <p><b>Goal:</b> reduce the rival to 0 HP each night; survive 7 nights to win the campaign.
    If your HP hits 0 you lose the night and may retry it.</p>
    <p><b>Suits counter in a wheel:</b> ● Lantern ×2 vs ▲ Gale ×2 vs ≈ Wave ×2 vs ◆ Reef ×2 vs ● Lantern.
    Countering cards deal <b>double damage</b> — watch for the red ×2 badge.</p>
    <p><b>Combos:</b> same suit back-to-back builds a chain (+ATK per link); two cards of one rank in a
    turn make a PAIR, three make a TRIO. <b>Intent:</b> the rival's next card and lane are always shown —
    and the storm adapts to your most common suit, so vary your hand.</p>
    <p><b>Controls:</b> click card → click lane, or keys 1–7 + Enter; Space ends turn; H asks the lamp
    for a hint; Esc pauses. Progress saves automatically.</p>
    <div class="title-btns">
      <button class="btn" data-action="resume">▶ Resume</button>
      <button class="btn ghost" data-action="title">Title screen</button>
      <button class="btn ghost" data-action="restart">↻ Restart night</button>
    </div>
  </div></div>`;
}
