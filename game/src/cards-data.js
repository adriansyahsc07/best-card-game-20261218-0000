// cards-data.js — the four storm suits, the 48-card set, and rival identities.
// Counter wheel: Lantern > Gale > Wave > Reef > Lantern (x2 damage).
export const SUITS = {
  lantern: { key: 'lantern', name: 'Lantern', shape: '●', color: '#ffd23e', dark: '#8a6a00', beats: 'gale', motto: 'Light cuts wind' },
  gale:    { key: 'gale',    name: 'Gale',    shape: '▲', color: '#3ee08a', dark: '#0d6b3c', beats: 'wave', motto: 'Wind scatters sea' },
  wave:    { key: 'wave',    name: 'Wave',    shape: '≈', color: '#38b6ff', dark: '#0b5d8f', beats: 'reef', motto: 'Sea wears stone' },
  reef:    { key: 'reef',    name: 'Reef',    shape: '◆', color: '#ff5a5a', dark: '#8f1d1d', beats: 'lantern', motto: 'Stone snuffs light' },
};
export const SUIT_KEYS = Object.keys(SUITS);
export const counterTargetOf = (suit) => SUITS[suit].beats;
export const suitThatBeats = (suit) => SUIT_KEYS.find((k) => SUITS[k].beats === suit);
export const isCounter = (atkSuit, defSuit) => SUITS[atkSuit].beats === defSuit;

const RANK_TITLES = ['Spark', 'Wick', 'Watcher', 'Keeper', 'Warden', 'Sentinel',
  'Harbourmaster', 'Stormcaller', 'Leviathan', 'Tempest', 'Cataclysm', 'The Last Light'];
const SUIT_NOUNS = { lantern: 'Lantern', gale: 'Gale', wave: 'Wave', reef: 'Reef' };

// One card definition per suit x rank 1..12 = 48 cards. Cost 1-4, ATK = rank.
export function makeCard(suit, rank, id) {
  return {
    id, suit, rank,
    name: `${RANK_TITLES[rank - 1]} of ${SUIT_NOUNS[suit]}`,
    cost: Math.ceil(rank / 3),
    atk: rank, hp: 4 + rank, maxHp: 4 + rank, buff: 0,
  };
}
export const ALL_CARD_DEFS = SUIT_KEYS.flatMap((s) =>
  Array.from({ length: 12 }, (_, i) => ({ suit: s, rank: i + 1 })));

export const RIVALS = [
  { name: 'Gale Warden', title: 'Herald of the First Wind', bias: 'gale', face: '🌀' },
  { name: 'The Drowned Choir', title: 'Voices Under the Hull', bias: 'wave', face: '🌊' },
  { name: 'Mother Tempest', title: 'She Who Unmakes Harbours', bias: 'reef', face: '⛈' },
];
export const GAME_TITLE = 'STORMLIGHT KEEPER';
export const GAME_SUBTITLE = '48 cards · 7 storm nights · 3 rivals · 24 boons';
