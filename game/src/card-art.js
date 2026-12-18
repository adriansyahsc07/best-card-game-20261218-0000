// card-art.js — procedural SVG artwork per suit; bigger ranks get grander scenes.
import { SUITS } from './cards-data.js';

function lanternArt(r, c) {
  const beams = r >= 7 ? `<path d="M50 34 L6 14 L6 54 Z M50 34 L94 14 L94 54 Z" fill="${c}" opacity=".35"/>` : '';
  const rays = Array.from({ length: Math.min(8, 2 + r) }, (_, i) => {
    const a = (i / Math.min(8, 2 + r)) * Math.PI * 2;
    return `<line x1="${50 + Math.cos(a) * 17}" y1="${34 + Math.sin(a) * 17}" x2="${50 + Math.cos(a) * 24}" y2="${34 + Math.sin(a) * 24}" stroke="${c}" stroke-width="2.4"/>`;
  }).join('');
  return `${beams}${rays}<circle cx="50" cy="34" r="14" fill="${c}"/><circle cx="50" cy="34" r="7" fill="#fff7d6"/>
    <path d="M42 52 h16 l3 22 h-22 Z" fill="#223"/><path d="M38 74 h24 M44 52 v22 M56 52 v22" stroke="${c}" stroke-width="2"/>`;
}
function galeArt(r, c) {
  const spirals = Array.from({ length: 1 + Math.floor(r / 4) }, (_, i) =>
    `<path d="M${14 + i * 8} ${22 + i * 16} q34 -14 52 0 q14 10 2 18 q-10 6 -16 -2" fill="none" stroke="${c}" stroke-width="${3 + i}" stroke-linecap="round" opacity="${1 - i * 0.22}"/>`).join('');
  return `${spirals}<path d="M50 8 L64 34 H36 Z" fill="${c}"/><path d="M20 84 q30 -12 60 0" stroke="${c}" fill="none" stroke-width="3"/>`;
}
function waveArt(r, c) {
  const rows = Array.from({ length: 2 + Math.floor(r / 3) }, (_, i) =>
    `<path d="M4 ${30 + i * 15} q12 -14 24 0 t24 0 t24 0 t24 0" fill="none" stroke="${c}" stroke-width="${3.4 - i * 0.3}" opacity="${1 - i * 0.16}"/>`).join('');
  return `<circle cx="76" cy="16" r="9" fill="#eaf6ff" opacity=".9"/>${rows}
    <path d="M30 24 q20 -20 34 -4 q-16 2 -20 12 Z" fill="${c}"/>`;
}
function reefArt(r, c) {
  const spikes = Array.from({ length: 3 + Math.floor(r / 3) }, (_, i) => {
    const x = 14 + i * 13, h = 26 + ((i * 17 + r * 7) % 34);
    return `<path d="M${x} 88 L${x + 7} ${88 - h} L${x + 14} 88 Z" fill="${c}" opacity="${0.55 + (i % 3) * 0.2}"/>`;
  }).join('');
  return `<path d="M50 6 L66 26 L50 46 L34 26 Z" fill="${c}"/><path d="M50 14 L58 26 L50 38 L42 26 Z" fill="#ffe1e1"/>${spikes}`;
}
const ART = { lantern: lanternArt, gale: galeArt, wave: waveArt, reef: reefArt };

export function cardArtSvg(card) {
  const suit = SUITS[card.suit];
  const pips = '●'.repeat(Math.min(6, Math.ceil(card.rank / 2)));
  return `<svg viewBox="0 0 100 96" class="card-art" aria-hidden="true">
    <rect width="100" height="96" fill="${suit.dark}"/>
    <rect width="100" height="96" fill="url(#g-${card.suit})" opacity=".55"/>
    <defs><linearGradient id="g-${card.suit}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".35"/><stop offset="1" stop-color="#000000" stop-opacity=".45"/>
    </linearGradient></defs>
    ${ART[card.suit](card.rank, suit.color)}
    <text x="50" y="93" text-anchor="middle" font-size="7" fill="${suit.color}" letter-spacing="2">${pips}</text>
  </svg>`;
}
export function cardBackSvg() {
  return `<svg viewBox="0 0 100 140" class="card-back-art" aria-hidden="true">
    <rect width="100" height="140" fill="#12283f"/>
    <path d="M50 18 L88 70 L50 122 L12 70 Z" fill="none" stroke="#ffd23e" stroke-width="3"/>
    <circle cx="50" cy="70" r="17" fill="#ffd23e"/><circle cx="50" cy="70" r="8" fill="#fff7d6"/>
    <path d="M8 128 q14 -10 28 0 t28 0 t28 0" stroke="#38b6ff" fill="none" stroke-width="3"/>
  </svg>`;
}
