export const BANDS = {
  SELF: 'self',
  ALWAYS_AGGRESSIVE: 'always_aggressive',
  FLEE: 'flee',
  AGGRESSIVE: 'aggressive',
  WARY: 'wary',
  PASSIVE: 'passive',
};

export const BAND_META = {
  [BANDS.SELF]:              { label: '—',      bg: '#0e1020', text: '#3a3f6e' },
  [BANDS.ALWAYS_AGGRESSIVE]: { label: 'HOSTILE', bg: '#2d1a5e', text: '#c4a8ff' },
  [BANDS.FLEE]:              { label: 'FLEE',    bg: '#6b0000', text: '#ff9b9b' },
  [BANDS.AGGRESSIVE]:        { label: 'AGGRO',   bg: '#7a2b00', text: '#ffb07a' },
  [BANDS.WARY]:              { label: 'WARY',    bg: '#7d5a00', text: '#ffd96a' },
  [BANDS.PASSIVE]:           { label: 'PASSIVE', bg: '#145a32', text: '#82e5b5' },
};

export function getBand(standing, observerFaction, isSelf = false, attackOnSight = false) {
  if (isSelf) return BANDS.SELF;
  if (observerFaction.always_aggressive) return BANDS.ALWAYS_AGGRESSIVE;
  let band;
  if (standing > observerFaction.passive_threshold)     band = BANDS.PASSIVE;
  else if (standing > observerFaction.aggressive_threshold) band = BANDS.WARY;
  else if (standing > observerFaction.flee_threshold)   band = BANDS.AGGRESSIVE;
  else                                                   band = BANDS.FLEE;
  // attack_on_sight overrides passive/wary → aggressive
  if (attackOnSight && (band === BANDS.PASSIVE || band === BANDS.WARY)) band = BANDS.AGGRESSIVE;
  return band;
}

export function generateId(name) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'faction';
  return base + '_' + Math.random().toString(36).slice(2, 6);
}

export function clampStanding(v) {
  return Math.max(-100, Math.min(100, Math.round(v)));
}

export function downloadJson(data, filename = 'factions.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
