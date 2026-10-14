// LinkMe's hand-drawn icon set. One consistent family: 24px grid, rounded
// 2.2px strokes in currentColor, with an optional soft duotone fill (class "f").
// Reactions use full-colour "stickers" in the same ink-outlined style as the cast.

const P = {
  // ---- interface
  mic: '<rect class="f" x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  tools: '<path class="f" d="M14.5 3.5a4.5 4.5 0 0 0-4.2 6.1L3.9 16a2 2 0 0 0 2.8 2.8l6.4-6.4a4.5 4.5 0 0 0 6.1-4.2l-2.7 1.1-2.3-2.3 1.1-2.7z"/><path d="M15 15.5l3.5 3.5M17 14l3.5 3.5-1.5 1.5"/>',
  chart: '<path d="M3.5 20.5h17"/><rect class="f" x="5" y="11" width="3.4" height="7" rx="1.2"/><rect class="f" x="10.3" y="5.5" width="3.4" height="12.5" rx="1.2"/><rect class="f" x="15.6" y="13.5" width="3.4" height="4.5" rx="1.2"/>',
  help: '<circle class="f" cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 0 1 5.2 1c0 1.8-2.6 2.2-2.6 3.8"/><path d="M12 17.3v.01" stroke-width="3"/>',
  'arrow-right': '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  'arrow-left': '<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>',
  lock: '<rect class="f" x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>',
  unlock: '<rect class="f" x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.6"/><path d="M12 14.5v2.5"/>',
  link: '<path d="M9.8 14.2a4 4 0 0 0 5.6 0l3.4-3.4a4 4 0 0 0-5.6-5.6l-1.1 1.1"/><path d="M14.2 9.8a4 4 0 0 0-5.6 0l-3.4 3.4a4 4 0 0 0 5.6 5.6l1.1-1.1"/>',
  'thumb-up': '<path class="f" d="M7 11v9.5H4.6A1.6 1.6 0 0 1 3 18.9v-6.3A1.6 1.6 0 0 1 4.6 11z"/><path d="M7 11l3.8-6.8a2 2 0 0 1 3.7 1.4L13.6 9.5h4.9a2 2 0 0 1 2 2.4l-1.3 6.8a2.2 2.2 0 0 1-2.2 1.8H7"/>',
  'thumb-down': '<g transform="rotate(180 12 12)"><path class="f" d="M7 11v9.5H4.6A1.6 1.6 0 0 1 3 18.9v-6.3A1.6 1.6 0 0 1 4.6 11z"/><path d="M7 11l3.8-6.8a2 2 0 0 1 3.7 1.4L13.6 9.5h4.9a2 2 0 0 1 2 2.4l-1.3 6.8a2.2 2.2 0 0 1-2.2 1.8H7"/></g>',
  copy: '<rect class="f" x="8.5" y="8.5" width="12" height="12" rx="2.6"/><path d="M15.5 8.5V6A2 2 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  share: '<path d="M12 3.5v11.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12.5v6.4A1.6 1.6 0 0 0 6.6 20.5h10.8a1.6 1.6 0 0 0 1.6-1.6v-6.4"/>',
  qr: '<rect class="f" x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect class="f" x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect class="f" x="3.5" y="13.5" width="7" height="7" rx="1.6"/><path d="M14 14h2.6v2.6H14zM17.9 17.9h2.6v2.6h-2.6zM17.9 14h2.6M14 17.9v2.6"/>',
  play: '<path class="f" d="M7.5 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L8.7 4.5a.8.8 0 0 0-1.2.7z"/>',
  pause: '<rect class="f" x="6.2" y="5" width="3.8" height="14" rx="1.3"/><rect class="f" x="14" y="5" width="3.8" height="14" rx="1.3"/>',
  next: '<path class="f" d="M5 6.2v11.6a.8.8 0 0 0 1.2.6l8.6-5.8a.8.8 0 0 0 0-1.2L6.2 5.6a.8.8 0 0 0-1.2.6z"/><path d="M18.5 5.5v13"/>',
  wave: '<path class="f" d="M8 13.5V6.8a1.5 1.5 0 0 1 3 0V12M11 11.5V5a1.5 1.5 0 0 1 3 0v6.5M14 11.5V6.5a1.5 1.5 0 0 1 3 0v7.8a6.2 6.2 0 0 1-6.2 6.2h-.6a6 6 0 0 1-4.7-2.3L3.7 15a1.6 1.6 0 0 1 2.4-2.1L8 15"/><path d="M19.5 3.5c1 .8 1.6 2 1.6 3.3M17.7 2.4c.4.2.8.5 1.1.8"/>',
  tv: '<rect class="f" x="2.5" y="6" width="19" height="12.5" rx="2.6"/><path d="M8.5 21.5h7M8.8 2.6 12 6l3.2-3.4"/>',
  volume: '<path class="f" d="M3.8 9.5h3.6L12 5.6v12.8l-4.6-3.9H3.8z"/><path d="M15.6 9a4.2 4.2 0 0 1 0 6M18.2 6.4a7.8 7.8 0 0 1 0 11.2"/>',
  mute: '<path class="f" d="M3.8 9.5h3.6L12 5.6v12.8l-4.6-3.9H3.8z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  exit: '<path d="M13 3.8H6.6A1.6 1.6 0 0 0 5 5.4v13.2a1.6 1.6 0 0 0 1.6 1.6H13"/><path d="M10 12h10.5M16.8 8.3 20.5 12l-3.7 3.7"/>',
  pencil: '<path class="f" d="M4 20l1-4.6L15.6 4.8a2.2 2.2 0 0 1 3.1 3.1L8.1 18.5z"/><path d="M13.6 6.8l3.1 3.1"/>',
  phone: '<rect class="f" x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.8 18.5h2.4"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  flag: '<path d="M5.5 21.5V3.5"/><path class="f" d="M5.5 4h12l-2.6 4.2L17.5 12.5h-12"/>',
  finish: '<path d="M5.5 21.5V3.5"/><path d="M5.5 4h13v8.5h-13"/><path class="f" d="M5.5 4h3.3v2.8H5.5zM12 4h3.3v2.8H12zM8.8 6.8H12v2.9H8.8zM15.3 6.8h3.2v2.9h-3.2zM5.5 9.7h3.3v2.8H5.5zM12 9.7h3.3v2.8H12z"/>',
  cards: '<rect class="f" x="3.5" y="5.5" width="10.5" height="14.5" rx="2" transform="rotate(-9 8.7 12.7)"/><rect x="9.5" y="4" width="10.5" height="14.5" rx="2" transform="rotate(7 14.7 11.2)"/>',
  timer: '<circle class="f" cx="12" cy="13.5" r="7.6"/><path d="M12 13.5V9.6M9.8 2.5h4.4M18.4 6.2l1.6-1.6"/>',
  keyboard: '<rect class="f" x="2.5" y="6" width="19" height="12.5" rx="2.6"/><path d="M6.2 10h.01M9.6 10h.01M13 10h.01M16.4 10h.01M7.5 14.5h9" stroke-width="2.4"/>',
  speech: '<path class="f" d="M4.2 5h15.6a1.7 1.7 0 0 1 1.7 1.7v8.6a1.7 1.7 0 0 1-1.7 1.7H10.5L5.8 20.5V17H4.2a1.7 1.7 0 0 1-1.7-1.7V6.7A1.7 1.7 0 0 1 4.2 5z"/><path d="M8 11h.01M12 11h.01M16 11h.01" stroke-width="2.8"/>',
  sparkle: '<path class="f" d="M11 3.5l1.9 5.3 5.3 1.9-5.3 1.9L11 17.9l-1.9-5.3-5.3-1.9 5.3-1.9z"/><path d="M18.5 15v4.5M16.2 17.3h4.6M18.5 2.8v2.6M17.2 4.1h2.6"/>',
  gamepad: '<path class="f" d="M7.2 7h9.6a5 5 0 0 1 4.8 6.4l-.9 3.1a2.6 2.6 0 0 1-4.3 1.2L15 16.3H9l-1.4 1.4a2.6 2.6 0 0 1-4.3-1.2l-.9-3.1A5 5 0 0 1 7.2 7z"/><path d="M8.2 10.4v3.2M6.6 12h3.2"/><path d="M15.4 11h.01M17.6 13.2h.01" stroke-width="2.8"/>',
  search: '<circle class="f" cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2l5.3 5.3"/>',
  bolt: '<path class="f" d="M13.2 2.5 4.8 13.6h6.4l-1 7.9 8.5-11.2h-6.4z"/>',
  faster: '<path class="f" d="M3.5 6.3v11.4a.7.7 0 0 0 1.1.6l7.4-5.7a.7.7 0 0 0 0-1.1L4.6 5.7a.7.7 0 0 0-1.1.6zM12.5 6.3v11.4a.7.7 0 0 0 1.1.6l7.4-5.7a.7.7 0 0 0 0-1.1l-7.4-5.8a.7.7 0 0 0-1.1.6z"/>',
  check: '<path d="M4.8 12.6l4.6 4.6L19.2 7.4"/>',
  'check-circle': '<circle class="f" cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8 5.4-5.6"/>',
  'x-circle': '<circle class="f" cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  party: '<path class="f" d="M3.8 20.2 8.4 7.8l7.8 7.8z"/><path d="M13.8 3.8c.6 1.6 0 3.1-1.6 3.7M20.2 10.2c-1.6.6-3.1 0-3.7-1.6M16.8 2.8l.5 1.6M20.7 6.7l1.6.5M15.3 8.7l3.4-3.4"/>',
  trophy: '<path class="f" d="M7.5 3.5h9v5.6a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4.8a2.6 2.6 0 0 0 3 4.4M16.5 5.5h2.7a2.6 2.6 0 0 1-3 4.4M12 13.6v3.4M8.4 20.5h7.2l-1-3.5H9.4z"/>',
  repeat: '<path d="M4 11.5a7.5 7.5 0 0 1 12.8-5.3L19.5 9M19.5 4.2V9h-4.8"/><path d="M20 12.5a7.5 7.5 0 0 1-12.8 5.3L4.5 15M4.5 19.8V15h4.8"/>',
  eye: '<path class="f" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path class="f" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><path d="M4 20 20 4"/>',
  undo: '<path d="M9 14.5 4 9.5l5-5"/><path d="M4 9.5h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 15v3.9a1.6 1.6 0 0 0 1.6 1.6h11.8a1.6 1.6 0 0 0 1.6-1.6V15"/>',
  download: '<path d="M12 4v11.5M7.5 11 12 15.5l4.5-4.5"/><path d="M4.5 15v3.9a1.6 1.6 0 0 0 1.6 1.6h11.8a1.6 1.6 0 0 0 1.6-1.6V15"/>',
  file: '<path class="f" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7"/><path class="f" d="M6.5 7l1 12.4A1.6 1.6 0 0 0 9.1 21h5.8a1.6 1.6 0 0 0 1.6-1.6l1-12.4z"/><path d="M10 11v6M14 11v6"/>',
  save: '<path class="f" d="M5 3.5h11l3.5 3.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z"/><path d="M7.5 3.5v5h8v-5M7.5 20.5v-6h9v6"/>',
  crown: '<path class="f" d="M3.5 8.2l4.2 4 4.3-7 4.3 7 4.2-4-1.6 10.3H5.1z"/><path d="M5.2 21h13.6"/>',
  users: '<circle class="f" cx="9" cy="8.5" r="3.5"/><path d="M2.8 20c.6-3.3 3.1-5.5 6.2-5.5s5.6 2.2 6.2 5.5"/><path d="M15.5 5.3a3.4 3.4 0 0 1 0 6.4M17.5 14.8c2 .7 3.3 2.6 3.7 5.2"/>',
  star: '<path class="f" d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.2 6-.9z"/>',
  minus: '<path d="M5.5 12h13"/>',
  envelope: '<rect class="f" x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  kick: '<path d="M7 7l10 10M17 7 7 17"/>',
  // ---- categories
  pop: '<path class="f" d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.2 6-.9z"/><path d="M19.5 2.8v2.4M18.3 4h2.4"/>',
  memes: '<circle class="f" cx="12" cy="12" r="9"/><path d="M7.5 10c.5-.9 1.8-.9 2.3 0M14.2 10c.5-.9 1.8-.9 2.3 0"/><path d="M7.4 13.6c1.2 2.5 3 3.6 4.9 3.6 1.9 0 3.5-1 4.3-3.1z"/>',
  swords: '<path class="f" d="M14.5 3.5h6v6l-9.2 9.2-6-6z"/><path d="M4 13.5l6.5 6.5M6.6 17.4 3.5 20.5M8.5 15.5l-3-3"/><path d="M9.5 3.5h-6v6"/><path d="M20.5 13.5 14 20M17.4 17.4l3.1 3.1"/>',
  swirl: '<circle class="f" cx="12" cy="12" r="9"/><path d="M12 12.2c0-.9.8-1.6 1.7-1.4 1.1.2 1.7 1.3 1.4 2.4-.4 1.5-2.1 2.3-3.6 1.9-2-.5-3-2.6-2.4-4.6.7-2.4 3.4-3.6 5.8-2.8"/>',
  popcorn: '<path class="f" d="M5.5 10.5h13l-1.7 10H7.2z"/><path d="M9.2 10.5l.7 10M14.8 10.5l-.7 10"/><path d="M5.6 10.5a2.4 2.4 0 0 1 .8-4.4 2.8 2.8 0 0 1 4.8-1.8 2.8 2.8 0 0 1 4.7.4 2.5 2.5 0 0 1 2.6 5.8"/>',
  football: '<circle class="f" cx="12" cy="12" r="9"/><path d="M12 7.6l3.2 2.3-1.2 3.8H10l-1.2-3.8z"/><path d="M12 7.6V3.2M15.2 9.9l4.2-1.4M14 13.7l2.6 3.6M10 13.7l-2.6 3.6M8.8 9.9 4.6 8.5"/>',
  cassette: '<rect class="f" x="2.5" y="5.5" width="19" height="13" rx="2.4"/><circle cx="8.5" cy="11" r="2"/><circle cx="15.5" cy="11" r="2"/><path d="M10.5 11h3M6.5 18.5l1.5-3h8l1.5 3"/>',
  dna: '<path d="M7 3c0 6 10 6 10 12 0 3-2 4.5-2 6M17 3c0 6-10 6-10 12 0 3 2 4.5 2 6"/><path d="M8.5 6.5h7M9.5 9.2h5M9.5 14.8h5M8.5 17.5h7"/>',
  music: '<path d="M9 17.5V5.5l11-2.2v12"/><circle class="f" cx="6.5" cy="17.5" r="2.7"/><circle class="f" cx="17.5" cy="15.3" r="2.7"/><path d="M9 9.2l11-2.2"/>',
  clapper: '<path class="f" d="M3.5 10h17v9.4a1.6 1.6 0 0 1-1.6 1.6H5.1a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M3.3 9.8 2.7 7a1.5 1.5 0 0 1 1.1-1.8l13.4-3.1a1.5 1.5 0 0 1 1.8 1.1l.6 2.7z"/><path d="M7.2 4.6l2.4 3.6M12 3.5l2.4 3.6"/>',
  atom: '<circle cx="12" cy="12" r="1.6" fill="currentColor"/><ellipse class="f" cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(-60 12 12)"/>',
  globe: '<circle class="f" cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
  columns: '<path class="f" d="M3 8.5 12 3.5l9 5z"/><path d="M3 8.5h18M5.5 11v7M10 11v7M14 11v7M18.5 11v7M3.5 20.5h17"/>',
  pizza: '<path class="f" d="M12 21.5 3.2 6.8C8.4 3.4 15.6 3.4 20.8 6.8z"/><path d="M4.8 9.3C9.4 6.8 14.6 6.8 19.2 9.3"/><circle cx="10" cy="12" r="1.3"/><circle cx="14" cy="14.5" r="1.1"/><circle cx="12.3" cy="9.6" r=".9"/>',
  medal: '<path d="M8 2.5l4 6 4-6"/><circle class="f" cx="12" cy="15" r="6"/><path d="M12 12.2l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
  book: '<path class="f" d="M4 4.5h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4.5h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  heart: '<path class="f" d="M12 20.5s-8.5-5-8.5-11A4.8 4.8 0 0 1 12 6.8a4.8 4.8 0 0 1 8.5 2.7c0 6-8.5 11-8.5 11z"/>',
  fire: '<path class="f" d="M12 21.5c-4 0-7-2.8-7-6.6 0-3.6 2.6-5.6 3.8-8.9 2.3 1.4 3 3.3 3 5 1-.7 1.6-2 1.6-3.5 2.6 1.7 5.6 4.6 5.6 7.6 0 3.6-3 6.4-7 6.4z"/>',
};

// Full-colour reaction stickers (ink outline + fills), 32px grid.
const INK = '#160d2e';
const st = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const face = (extra) => `<circle cx="16" cy="16" r="13" fill="#ffd166" ${st}/><path d="M7 19c2 4 6 6 9 6" fill="none" stroke="#ffb43b" stroke-width="2.5" opacity=".7"/>${extra}`;
const STICKERS = {
  laugh: face(`<path d="M9 12.5q2.2-2.6 4.4 0M18.6 12.5q2.2-2.6 4.4 0" fill="none" ${st}/><path d="M8.5 16.5h15q-.8 7-7.5 7t-7.5-7z" fill="${INK}"/><path d="M12 21.6q4 1.6 8 0" fill="#ff6b9a"/><path d="M5.5 13q-2 2.5-.8 4.5 1.8.6 2.5-1.7z" fill="#5ab0ff" ${st}/><path d="M26.5 13q2 2.5.8 4.5-1.8.6-2.5-1.7z" fill="#5ab0ff" ${st}/>`),
  fire: `<path d="M16 30c-6.4 0-11-4.2-11-10 0-5.4 4-8.4 5.8-13.4 3.6 2.2 4.6 5 4.6 7.6 1.6-1 2.6-3 2.6-5.4C22 11.4 27 15.8 27 20.2 27 25.8 22.4 30 16 30z" fill="#ff7a2f" ${st}/><path d="M16 29c-3 0-5.2-2-5.2-4.8 0-2.6 2-4 3-6.6 1.8 1 2.6 2.6 2.6 4 .8-.6 1.4-1.6 1.4-2.8 2 1.3 3.4 3.4 3.4 5.4 0 2.8-2.2 4.8-5.2 4.8z" fill="#ffd166"/>`,
  wow: face(`<ellipse cx="11.5" cy="13" rx="2.6" ry="3.2" fill="#fff" ${st}/><ellipse cx="20.5" cy="13" rx="2.6" ry="3.2" fill="#fff" ${st}/><circle cx="11.5" cy="13.4" r="1.3" fill="${INK}"/><circle cx="20.5" cy="13.4" r="1.3" fill="${INK}"/><ellipse cx="16" cy="21.5" rx="3" ry="3.6" fill="${INK}"/><path d="M7.5 7.5l2 1.5M24.5 7.5l-2 1.5" fill="none" ${st}/>`),
  cry: face(`<path d="M9 13q2.2 2.2 4.4 0M18.6 13q2.2 2.2 4.4 0" fill="none" ${st}/><path d="M11 22.5q5-4 10 0" fill="none" ${st}/><path d="M10.5 15.5v9.5" stroke="#5ab0ff" stroke-width="3" stroke-linecap="round"/><path d="M21.5 15.5v9.5" stroke="#5ab0ff" stroke-width="3" stroke-linecap="round"/>`),
  thumbs: `<path d="M10 14.5v13H5.8a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z" fill="#4cc3ff" ${st}/><path d="M10 14.5l5.4-9.4a2.6 2.6 0 0 1 4.8 1.8l-1.2 5.6h6.4a2.6 2.6 0 0 1 2.6 3l-1.6 9.4a3 3 0 0 1-3 2.6H10z" fill="#ffd166" ${st}/><path d="M18 17h6M18 21h5" fill="none" stroke="#e8a92c" stroke-width="2" stroke-linecap="round"/>`,
  think: face(`<path d="M9 11.5l4-1.2M19 10.2l4 1.4" fill="none" ${st}/><circle cx="11.5" cy="14" r="1.5" fill="${INK}"/><circle cx="20.5" cy="14" r="1.5" fill="${INK}"/><path d="M12 21.5q3-1.6 5 0t4-.6" fill="none" ${st}/><path d="M20 30v-6.5a2 2 0 0 1 4 0V25h1.5a2 2 0 0 1 2 2v1a3 3 0 0 1-3 3z" fill="#ffd166" ${st}/>`),
  skull: `<path d="M16 3.5c-6.6 0-11 4.6-11 10.4 0 3.6 1.8 6 4 7.2V25a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.9c2.2-1.2 4-3.6 4-7.2C27 8.1 22.6 3.5 16 3.5z" fill="#f4f1ff" ${st}/><circle cx="11.5" cy="14" r="3" fill="${INK}"/><circle cx="20.5" cy="14" r="3" fill="${INK}"/><path d="M16 17.5l-1.6 2.6h3.2z" fill="${INK}"/><path d="M13 23v4M16 23v4M19 23v4" ${st}/>`,
  heart: `<path d="M16 28.5S3.5 21 3.5 12.3A6.8 6.8 0 0 1 16 8.4a6.8 6.8 0 0 1 12.5 3.9C28.5 21 16 28.5 16 28.5z" fill="#ff4f8b" ${st}/><path d="M8.5 11.2a3 3 0 0 1 3-2.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`,
};

export const REACTIONS = ['laugh', 'fire', 'wow', 'cry', 'thumbs', 'think', 'skull', 'heart'];
export const PACK_ICONS = ['sparkle', 'star', 'heart', 'fire', 'bolt', 'crown', 'gamepad', 'music', 'book', 'globe', 'pizza', 'popcorn', 'football', 'link'];

export function icon(name, cls = '') {
  const body = P[name] || P.sparkle;
  return `<svg class="ic ic-${name}${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

export function sticker(name, cls = '') {
  const body = STICKERS[name];
  if (!body) return '';
  return `<svg class="stk stk-${name}${cls ? ` ${cls}` : ''}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function hasIcon(name) { return !!P[name]; }
