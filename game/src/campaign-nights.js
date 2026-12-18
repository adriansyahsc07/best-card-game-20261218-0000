// campaign-nights.js — the 7 storm nights and the 24-boon draft pool.
import { RIVALS, SUITS, SUIT_KEYS } from './cards-data.js';

// Night n: rival cycles through the 3 named rivals, HP and deck strength climb.
export function nightConfig(night) {
  const rival = night === 7 ? RIVALS[2] : RIVALS[(night - 1) % 3];
  return {
    night, rival,
    rivalHp: 34 + night * 12,
    label: ['First Squall', 'Rising Gale', 'The Choir Sings', 'Harbour of Teeth',
      'Black Water', 'The Long Dark', 'Mother Tempest Herself'][night - 1],
  };
}
export const TOTAL_NIGHTS = 7;

export function emptyMods() {
  return { maxHp: 0, energy: 0, draw: 0, healNight: 0, chainPower: 0, pairPower: 0,
    shield: 0, suitAtk: {}, discount: {} };
}

const suitBoons = SUIT_KEYS.flatMap((s) => [
  { id: `atk-${s}`, icon: SUITS[s].shape, suit: s, name: `${SUITS[s].name} Oil`,
    desc: `Your ${SUITS[s].name} cards get +2 ATK forever.`,
    apply: (m) => { m.suitAtk[s] = (m.suitAtk[s] || 0) + 2; } },
  { id: `disc-${s}`, icon: SUITS[s].shape, suit: s, name: `${SUITS[s].name} Favour`,
    desc: `Your ${SUITS[s].name} cards cost 1 less energy.`,
    apply: (m) => { m.discount[s] = (m.discount[s] || 0) + 1; } },
]);
const specialBoons = [
  { id: 'hull', icon: '⚓', name: 'Iron Hull', desc: '+12 max HP and heal 12 now.',
    apply: (m, p) => { m.maxHp += 12; p.maxHp += 12; p.hp += 12; } },
  { id: 'lamp', icon: '🔦', name: 'Second Lamp', desc: '+1 energy every turn.',
    apply: (m) => { m.energy += 1; } },
  { id: 'charts', icon: '🗺', name: 'Tide Charts', desc: 'Draw +1 card every turn.',
    apply: (m) => { m.draw += 1; } },
  { id: 'soup', icon: '🍲', name: 'Keeper’s Soup', desc: 'Heal 8 HP after every night.',
    apply: (m) => { m.healNight += 8; } },
  { id: 'chain', icon: '⛓', name: 'Harbour Chain', desc: 'Suit-chains grant +1 extra ATK per link.',
    apply: (m) => { m.chainPower += 1; } },
  { id: 'twins', icon: '✦', name: 'Twin Stars', desc: 'Pairs and trios grant +2 extra ATK.',
    apply: (m) => { m.pairPower += 2; } },
  { id: 'breakwater', icon: '🧱', name: 'Breakwater', desc: 'Block the first 6 damage each night.',
    apply: (m) => { m.shield += 6; } },
  { id: 'feast', icon: '🐟', name: 'Fisherman’s Feast', desc: 'Heal 18 HP now.',
    apply: (m, p) => { p.hp = Math.min(p.maxHp, p.hp + 18); } },
  { id: 'keel', icon: '⛵', name: 'Deep Keel', desc: '+8 max HP, heal 8, block 3 each night.',
    apply: (m, p) => { m.maxHp += 8; p.maxHp += 8; p.hp += 8; m.shield += 3; } },
  { id: 'grog', icon: '🍺', name: 'Storm Grog', desc: '+1 energy, but the lamp burns low: heal 4 after each night.',
    apply: (m) => { m.energy += 1; m.healNight += 4; } },
  { id: 'lens', icon: '🔭', name: 'Fresnel Lens', desc: 'ALL your suits get +1 ATK.',
    apply: (m) => { for (const s of SUIT_KEYS) m.suitAtk[s] = (m.suitAtk[s] || 0) + 1; } },
  { id: 'bell', icon: '🔔', name: 'Fog Bell', desc: 'Draw +1 card, chains +1 ATK per link.',
    apply: (m) => { m.draw += 1; m.chainPower += 1; } },
  { id: 'anchor', icon: '⚓', name: 'Storm Anchor', desc: '+16 max HP.',
    apply: (m, p) => { m.maxHp += 16; p.maxHp += 16; } },
  { id: 'sails', icon: '🌬', name: 'Tailwind Sails', desc: 'Pairs +3 ATK and heal 6 after each night.',
    apply: (m) => { m.pairPower += 3; m.healNight += 6; } },
  { id: 'oilskin', icon: '🧥', name: 'Oilskin Coat', desc: 'Block 10 damage each night.',
    apply: (m) => { m.shield += 10; } },
  { id: 'compass', icon: '🧭', name: 'True Compass', desc: 'Draw +1, +6 max HP.',
    apply: (m, p) => { m.draw += 1; m.maxHp += 6; p.maxHp += 6; } },
];
export const BOONS = [...suitBoons, ...specialBoons]; // 8 + 16 = 24 boons

export function draftChoices(rng, takenIds) {
  const pool = BOONS.filter((b) => !takenIds.includes(b.id));
  const picks = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length) {
    picks.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  }
  return picks;
}
