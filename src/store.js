import { create } from 'zustand';
import { generateId, clampStanding, downloadJson } from './utils';

function mkFaction(overrides = {}) {
  return {
    id: generateId(overrides.name || 'faction'),
    name: 'New Faction',
    color: '#888888',
    always_aggressive: false,
    passive_threshold: 0,
    aggressive_threshold: -20,
    flee_threshold: -60,
    cowardice: 50,
    level_flee_multiplier: 1.0,
    numbers_boldness_ratio: 2.0,
    aggression_bonus: 20,
    enrage_hits: 3,
    grudge_decay_turns: 20,
    standing_change_on_hit: -15,
    standing_change_on_kill: -40,
    ...overrides,
  };
}

function mkRel(standing = 0, aos = false, notes = '') {
  return { initial_standing: standing, attack_on_sight: aos, notes };
}

// ── TerminalFantasy Faction Data ──────────────────────────────────────────────
//
// initial_standing = D_A.get(B) + D_B.get(A)   (combined disposition, no rep)
// This matches the game formula: combined_score < 0 → attack
// passive_threshold = 0 aligns with the game's threshold.
//
// Source: src/factions.rs DISPOSITION_* constants

const FACTIONS = [
  // Creature factions
  mkFaction({ id: 'rattus',          name: 'Rattus',          color: '#9c7a4f', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -40,  cowardice: 80, level_flee_multiplier: 2.5, numbers_boldness_ratio: 3.0, aggression_bonus: 25, enrage_hits: 0, grudge_decay_turns: 30, standing_change_on_hit: -15, standing_change_on_kill: -40 }),
  mkFaction({ id: 'vampyrus',        name: 'Vampyrus',        color: '#5a3d7a', passive_threshold: 0, aggressive_threshold: -25, flee_threshold: -45,  cowardice: 65, level_flee_multiplier: 1.5, numbers_boldness_ratio: 2.5, aggression_bonus: 15, enrage_hits: 3, grudge_decay_turns: 25, standing_change_on_hit: -12, standing_change_on_kill: -35 }),
  mkFaction({ id: 'arachnids',       name: 'Arachnids',       color: '#2a3a1a', passive_threshold: 0, aggressive_threshold: -15, flee_threshold: -80,  cowardice: 20, level_flee_multiplier: 0.5, numbers_boldness_ratio: 1.5, aggression_bonus: 30, enrage_hits: 2, grudge_decay_turns: 15, standing_change_on_hit: -20, standing_change_on_kill: -50 }),
  mkFaction({ id: 'kobold',          name: 'Kobold',          color: '#b58a14', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -55,  cowardice: 55, level_flee_multiplier: 1.2, numbers_boldness_ratio: 2.0, aggression_bonus: 20, enrage_hits: 3, grudge_decay_turns: 20, standing_change_on_hit: -18, standing_change_on_kill: -45 }),
  mkFaction({ id: 'greenskins',      name: 'Greenskins',      color: '#4a8b2a', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -90,  cowardice: 25, level_flee_multiplier: 0.6, numbers_boldness_ratio: 1.8, aggression_bonus: 30, enrage_hits: 2, grudge_decay_turns: 10, standing_change_on_hit: -20, standing_change_on_kill: -50 }),
  mkFaction({ id: 'canis',           name: 'Canis',           color: '#8a9aaa', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -70,  cowardice: 35, level_flee_multiplier: 1.0, numbers_boldness_ratio: 2.0, aggression_bonus: 25, enrage_hits: 3, grudge_decay_turns: 20, standing_change_on_hit: -18, standing_change_on_kill: -45 }),
  mkFaction({ id: 'ursus',           name: 'Ursus',           color: '#8a5a3a', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 10, level_flee_multiplier: 0.2, numbers_boldness_ratio: 2.5, aggression_bonus: 20, enrage_hits: 2, grudge_decay_turns: 15, standing_change_on_hit: -22, standing_change_on_kill: -55 }),
  mkFaction({ id: 'brigands',        name: 'Brigands',        color: '#c0392b', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -75,  cowardice: 45, level_flee_multiplier: 1.1, numbers_boldness_ratio: 2.0, aggression_bonus: 20, enrage_hits: 3, grudge_decay_turns: 15, standing_change_on_hit: -20, standing_change_on_kill: -50 }),
  mkFaction({ id: 'undead',          name: 'Undead',          color: '#9b59b6', always_aggressive: true, cowardice: 0, level_flee_multiplier: 0, enrage_hits: 0, grudge_decay_turns: 0, standing_change_on_hit: -25, standing_change_on_kill: -60 }),
  mkFaction({ id: 'strathmoor',      name: 'Strathmoor',      color: '#1a7a4a', passive_threshold: 0, aggressive_threshold: -30, flee_threshold: -999, cowardice: 0,  level_flee_multiplier: 0,   numbers_boldness_ratio: 1.0, aggression_bonus: 10, enrage_hits: 5, grudge_decay_turns: 40, standing_change_on_hit: -30, standing_change_on_kill: -80 }),
  mkFaction({ id: 'cervidae',        name: 'Cervidae',        color: '#c4954a', passive_threshold: 0, aggressive_threshold: -5,  flee_threshold: -20,  cowardice: 95, level_flee_multiplier: 3.0, numbers_boldness_ratio: 10.0, aggression_bonus: 5, enrage_hits: 0, grudge_decay_turns: 5,  standing_change_on_hit: -30, standing_change_on_kill: -70 }),
  // Player class factions (source: factions.rs player_faction_for_class)
  mkFaction({ id: 'the_order',        name: 'The Order',        color: '#c9a84c', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -20, standing_change_on_kill: -50 }),
  mkFaction({ id: 'thieves_guild',    name: "Thieves' Guild",   color: '#3d5a8a', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -15, standing_change_on_kill: -40 }),
  mkFaction({ id: 'the_academy',      name: 'The Academy',      color: '#2980b9', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -15, standing_change_on_kill: -40 }),
  mkFaction({ id: 'the_church',       name: 'The Church',       color: '#f39c12', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -20, standing_change_on_kill: -50 }),
  mkFaction({ id: 'dark_brotherhood', name: 'Dark Brotherhood', color: '#6c3483', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -20, standing_change_on_kill: -50 }),
  mkFaction({ id: 'the_hermitage',    name: 'The Hermitage',    color: '#e07b39', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -15, standing_change_on_kill: -40 }),
  mkFaction({ id: 'the_wanderers',    name: 'The Wanderers',    color: '#e91e8c', passive_threshold: 0, aggressive_threshold: -20, flee_threshold: -999, cowardice: 0, level_flee_multiplier: 0, standing_change_on_hit: -15, standing_change_on_kill: -40 }),
];

// ── Combined disposition scores ───────────────────────────────────────────────
// combined(A,B) = DISPOSITION_A.get(B) + DISPOSITION_B.get(A)   (symmetric)
// Directly read from factions.rs DISPOSITION_* constants.
// All values are bidirectional: set both A→B and B→A to the same score.
const COMBINED = {
  // ── creature × creature ───────────────────────────────────────────────────
  'rattus:vampyrus':        10,   // rats and bats coexist peacefully
  'rattus:arachnids':        5,   // oddly tolerant (game data)
  'rattus:kobold':           0,
  'rattus:greenskins':       0,
  'rattus:canis':          -10,   // wolves hunt rats
  'rattus:ursus':           -5,
  'rattus:brigands':         0,
  'rattus:undead':         -20,
  'rattus:strathmoor':       5,
  'rattus:cervidae':        10,   // small harmless animals
  'vampyrus:arachnids':    -10,
  'vampyrus:kobold':         0,
  'vampyrus:greenskins':     0,
  'vampyrus:canis':        -20,
  'vampyrus:ursus':          0,
  'vampyrus:brigands':       0,
  'vampyrus:undead':         5,   // vampyrus + undead have slight affinity
  'vampyrus:strathmoor':     0,
  'vampyrus:cervidae':       0,
  'arachnids:kobold':      -10,
  'arachnids:greenskins':  -10,
  'arachnids:canis':       -10,
  'arachnids:ursus':       -10,
  'arachnids:brigands':    -10,
  'arachnids:undead':      -30,
  'arachnids:strathmoor':  -20,
  'arachnids:cervidae':    -10,
  'kobold:greenskins':      10,   // kobolds partially allied with greenskins
  'kobold:canis':          -10,
  'kobold:ursus':          -15,
  'kobold:brigands':       -10,
  'kobold:undead':         -20,
  'kobold:strathmoor':       0,
  'kobold:cervidae':         0,
  'greenskins:canis':        0,
  'greenskins:ursus':       -5,
  'greenskins:brigands':     0,
  'greenskins:undead':     -20,
  'greenskins:strathmoor':   0,
  'greenskins:cervidae':     0,
  'canis:ursus':           -20,   // competing predators
  'canis:brigands':         10,   // wolves tolerate brigands (game data: +5 each)
  'canis:undead':          -20,
  'canis:strathmoor':       10,   // wolves are respected by nature
  'canis:cervidae':         -5,   // wolves hunt deer (but combined is low due to cervidae tolerance)
  'ursus:brigands':        -20,
  'ursus:undead':          -20,
  'ursus:strathmoor':       10,   // bears are respected by nature
  'ursus:cervidae':          0,
  'brigands:undead':       -20,
  'brigands:strathmoor':     0,
  'brigands:cervidae':       0,
  'undead:strathmoor':       0,   // undead+nature are neutral (game data)
  'undead:cervidae':         0,
  'strathmoor:cervidae':    25,   // ents cherish deer
  // ── creature × player class faction ──────────────────────────────────────
  'rattus:the_order':      -20,
  'rattus:thieves_guild':   15,   // rats like thieves
  'rattus:the_academy':      0,
  'rattus:the_church':     -15,
  'rattus:dark_brotherhood': 10,
  'rattus:the_hermitage':    0,
  'rattus:the_wanderers':    0,
  'vampyrus:the_order':    -45,
  'vampyrus:thieves_guild': -15,
  'vampyrus:the_academy':  -20,
  'vampyrus:the_church':   -60,  // bats vs. church: very hostile
  'vampyrus:dark_brotherhood': 20,
  'vampyrus:the_hermitage':-20,
  'vampyrus:the_wanderers': -10,
  'arachnids:the_order':   -30,
  'arachnids:thieves_guild':-20,
  'arachnids:the_academy': -25,
  'arachnids:the_church':  -30,
  'arachnids:dark_brotherhood': -15,
  'arachnids:the_hermitage':-20,
  'arachnids:the_wanderers':-25,
  'kobold:the_order':      -40,
  'kobold:thieves_guild':  -15,
  'kobold:the_academy':    -25,
  'kobold:the_church':     -35,
  'kobold:dark_brotherhood':  0,
  'kobold:the_hermitage':  -15,
  'kobold:the_wanderers':  -15,
  'greenskins:the_order':  -50,
  'greenskins:thieves_guild':-25,
  'greenskins:the_academy':-35,
  'greenskins:the_church': -40,
  'greenskins:dark_brotherhood': -15,
  'greenskins:the_hermitage':-25,
  'greenskins:the_wanderers':-25,
  'canis:the_order':       -20,
  'canis:thieves_guild':   -15,
  'canis:the_academy':     -10,
  'canis:the_church':      -15,
  'canis:dark_brotherhood': -10,
  'canis:the_hermitage':     0,  // canis+hermitage: monks respect wolves
  'canis:the_wanderers':   -10,
  'ursus:the_order':       -10,
  'ursus:thieves_guild':   -15,
  'ursus:the_academy':      -5,
  'ursus:the_church':      -10,
  'ursus:dark_brotherhood': -10,
  'ursus:the_hermitage':     5,  // bears respect monks
  'ursus:the_wanderers':    -5,
  'brigands:the_order':    -55,
  'brigands:thieves_guild':  15,  // brigands tolerate thieves
  'brigands:the_academy':  -20,
  'brigands:the_church':   -40,
  'brigands:dark_brotherhood': 0,
  'brigands:the_hermitage':-15,
  'brigands:the_wanderers': -10,
  'undead:the_order':      -60,
  'undead:thieves_guild':  -30,
  'undead:the_academy':    -30,
  'undead:the_church':     -75,  // church vs undead: most hostile pair in the game
  'undead:dark_brotherhood': 30, // dark brotherhood has undead affinity
  'undead:the_hermitage':  -30,
  'undead:the_wanderers':  -30,
  'strathmoor:the_order':    5,
  'strathmoor:thieves_guild':-5,
  'strathmoor:the_academy':  10,
  'strathmoor:the_church':   10,
  'strathmoor:dark_brotherhood': -25,
  'strathmoor:the_hermitage': 25, // ents deeply respect monks
  'strathmoor:the_wanderers':10,
  'cervidae:the_order':      0,
  'cervidae:thieves_guild':  -5,
  'cervidae:the_academy':    0,
  'cervidae:the_church':     10,
  'cervidae:dark_brotherhood':-15,
  'cervidae:the_hermitage':  20,  // deer are sacred to hermitage
  'cervidae:the_wanderers':  10,
  // ── player class faction × player class faction ───────────────────────────
  'the_order:thieves_guild':    -20,
  'the_order:the_academy':       10,
  'the_order:the_church':        20,  // close allies
  'the_order:dark_brotherhood':  -50, // ancient enemies
  'the_order:the_hermitage':     10,
  'the_order:the_wanderers':      0,
  'thieves_guild:the_academy':    0,
  'thieves_guild:the_church':    -20,
  'thieves_guild:dark_brotherhood': -5,
  'thieves_guild:the_hermitage':   0,
  'thieves_guild:the_wanderers':  20,  // rogues and bards overlap
  'the_academy:the_church':        0,
  'the_academy:dark_brotherhood': -25,
  'the_academy:the_hermitage':    10,
  'the_academy:the_wanderers':    10,
  'the_church:dark_brotherhood':  -60, // the church's greatest enemy
  'the_church:the_hermitage':      20,
  'the_church:the_wanderers':       0,
  'dark_brotherhood:the_hermitage': -20,
  'dark_brotherhood:the_wanderers': -15,
  'the_hermitage:the_wanderers':    10,
};

// Attack on sight: set where combined_score ≤ -50 (fierce, irreversible hostility)
const AOS_PAIRS = new Set([
  'greenskins:the_order',    'the_order:greenskins',
  'brigands:the_order',      'the_order:brigands',
  'undead:the_order',        'the_order:undead',
  'undead:the_church',       'the_church:undead',
  'vampyrus:the_church',     'the_church:vampyrus',
  'the_church:dark_brotherhood', 'dark_brotherhood:the_church',
  'the_order:dark_brotherhood',  'dark_brotherhood:the_order',
]);

// ── Build the full relationships map ─────────────────────────────────────────
const RELATIONSHIPS = {};
const factionIds = FACTIONS.map(f => f.id);

// Normalise key so COMBINED lookup always finds the entry
function lookupScore(a, b) {
  const key1 = `${a}:${b}`;
  const key2 = `${b}:${a}`;
  if (key1 in COMBINED) return COMBINED[key1];
  if (key2 in COMBINED) return COMBINED[key2];
  return 0; // default neutral if not defined (diagonal handled by UI)
}

for (const a of factionIds) {
  for (const b of factionIds) {
    if (a === b) continue;
    const key = `${a}:${b}`;
    const score = lookupScore(a, b);
    const aos = AOS_PAIRS.has(key);
    RELATIONSHIPS[key] = mkRel(score, aos);
  }
}

// ── Classes: Warrior, Cleric, etc. (source: character.rs)
// Colors reflect class archetype. These appear in the Class Offsets modal.
const CLASSES = [
  { id: 'warrior',      name: 'Warrior',      color: '#c0392b' },
  { id: 'cleric',       name: 'Cleric',        color: '#f0d060' },
  { id: 'paladin',      name: 'Paladin',       color: '#e8d44d' },
  { id: 'ranger',       name: 'Ranger',        color: '#27ae60' },
  { id: 'shadowknight', name: 'Shadow Knight', color: '#8e44ad' },
  { id: 'druid',        name: 'Druid',         color: '#1abc9c' },
  { id: 'monk',         name: 'Monk',          color: '#e67e22' },
  { id: 'bard',         name: 'Bard',          color: '#e91e8c' },
  { id: 'rogue',        name: 'Rogue',         color: '#2c3e50' },
  { id: 'shaman',       name: 'Shaman',        color: '#16a085' },
  { id: 'necromancer',  name: 'Necromancer',   color: '#6c3483' },
  { id: 'wizard',       name: 'Wizard',        color: '#2980b9' },
  { id: 'magician',     name: 'Magician',      color: '#d35400' },
  { id: 'enchanter',    name: 'Enchanter',     color: '#9b59b6' },
  // Races (character.rs Race enum — affect starting reputation)
  { id: 'race_human',    name: 'Human (Race)',    color: '#95a5a6' },
  { id: 'race_woodelf',  name: 'Wood Elf (Race)', color: '#5dbb63' },
  { id: 'race_highelf',  name: 'High Elf (Race)', color: '#a8c8ff' },
  { id: 'race_darkelf',  name: 'Dark Elf (Race)', color: '#8e44ad' },
  { id: 'race_halfelf',  name: 'Half Elf (Race)', color: '#78d6c8' },
  { id: 'race_dwarf',    name: 'Dwarf (Race)',     color: '#b7950b' },
  { id: 'race_troll',    name: 'Troll (Race)',     color: '#58d68d' },
  { id: 'race_ogre',     name: 'Ogre (Race)',      color: '#e74c3c' },
  { id: 'race_halfling', name: 'Halfling (Race)',  color: '#f4d03f' },
  { id: 'race_gnome',    name: 'Gnome (Race)',     color: '#f39c12' },
  { id: 'race_saurian',  name: 'Saurian (Race)',   color: '#1abc9c' },
];

// ── Class standing offsets relative to the faction baseline ──────────────────
// Source: factions.rs (apply_nature_class_bonus, player_faction_for_class, disposition values)
// offset > 0: this class starts more friendly with that faction
// offset < 0: this class starts more hostile (negative reputation modifier)
const CLASS_OFFSETS = {
  // ── Classes ───────────────────────────────────────────────────────────────
  // Paladin: holy warrior, extra hostility toward undead/vampyrus, bonus with church
  'paladin:undead':          -20, 'paladin:vampyrus':        -10,
  'paladin:strathmoor':       10, 'paladin:the_church':       15,
  'paladin:dark_brotherhood': -15,

  // Cleric: divine healer, hates undead
  'cleric:undead':           -20, 'cleric:vampyrus':          -10,
  'cleric:the_church':        20, 'cleric:dark_brotherhood':  -15,
  'cleric:strathmoor':        10,

  // Ranger: nature affinity — bonus with animal factions (apply_nature_class_bonus: +30)
  'ranger:canis':             30, 'ranger:ursus':             30,
  'ranger:rattus':            30, 'ranger:cervidae':          30,
  'ranger:strathmoor':        20, 'ranger:vampyrus':          10,
  'ranger:dark_brotherhood':  -10,

  // Shadow Knight: dark magic, affinity with undead
  'shadowknight:undead':      30, 'shadowknight:dark_brotherhood': 20,
  'shadowknight:vampyrus':    15, 'shadowknight:the_church':  -15,
  'shadowknight:strathmoor':  -10,

  // Druid: deep nature bond (apply_nature_class_bonus: +30 + extra)
  'druid:canis':              30, 'druid:ursus':              30,
  'druid:rattus':             30, 'druid:cervidae':           30,
  'druid:strathmoor':         30, 'druid:vampyrus':           15,
  'druid:greenskins':        -10, 'druid:dark_brotherhood':   -15,

  // Monk: peaceful, respected by nature
  'monk:strathmoor':          15, 'monk:canis':               10,
  'monk:ursus':               10, 'monk:cervidae':             10,
  'monk:dark_brotherhood':    -10,

  // Bard: charming, some criminal connections
  'bard:thieves_guild':       15, 'bard:brigands':            10,
  'bard:greenskins':          10, 'bard:the_wanderers':       20,

  // Rogue: criminal underworld ties
  'rogue:thieves_guild':      20, 'rogue:brigands':           15,
  'rogue:rattus':             10, 'rogue:the_order':          -10,
  'rogue:the_church':        -10,

  // Shaman: spirit animals
  'shaman:canis':             30, 'shaman:ursus':             30,
  'shaman:rattus':            30, 'shaman:cervidae':          30,
  'shaman:strathmoor':        15, 'shaman:undead':            -10,

  // Necromancer: master of undead, feared by nature
  'necromancer:undead':       40, 'necromancer:dark_brotherhood': 20,
  'necromancer:vampyrus':     20, 'necromancer:strathmoor':   -20,
  'necromancer:the_church':   -20, 'necromancer:canis':        -10,

  // Wizard: scholarly, broadly neutral
  'wizard:the_academy':       15, 'wizard:strathmoor':         5,
  'wizard:dark_brotherhood':  -10,

  // Magician: elemental summoner
  'magician:the_academy':     15, 'magician:strathmoor':       5,

  // Enchanter: mind magic, some affinity with night creatures
  'enchanter:vampyrus':       15, 'enchanter:undead':           5,
  'enchanter:the_academy':    15,

  // ── Races ─────────────────────────────────────────────────────────────────
  // Wood Elf: forest native
  'race_woodelf:strathmoor':  20, 'race_woodelf:canis':        15,
  'race_woodelf:cervidae':    15, 'race_woodelf:greenskins':   -10,

  // High Elf: ancient and refined
  'race_highelf:strathmoor':  15, 'race_highelf:the_academy':  10,
  'race_highelf:greenskins':  -10, 'race_highelf:dark_brotherhood': -10,

  // Dark Elf: reviled by most (characters start with negative rep with many)
  'race_darkelf:undead':       15, 'race_darkelf:dark_brotherhood': 10,
  'race_darkelf:strathmoor':  -20, 'race_darkelf:the_church':   -15,
  'race_darkelf:the_order':   -10, 'race_darkelf:canis':         -5,

  // Half Elf: adaptable
  'race_halfelf:strathmoor':   10,

  // Dwarf: ancient enmity with greenskins
  'race_dwarf:greenskins':    -15, 'race_dwarf:kobold':         -10,
  'race_dwarf:the_order':      10, 'race_dwarf:undead':         -10,

  // Troll: feared by most, allied with greenskins
  'race_troll:greenskins':     10, 'race_troll:kobold':          5,
  'race_troll:the_order':     -10, 'race_troll:the_church':     -10,

  // Ogre: brute force, greenskin alliance
  'race_ogre:greenskins':      10, 'race_ogre:the_order':       -10,
  'race_ogre:the_church':     -10,

  // Halfling: gentle folk, friendly to small creatures
  'race_halfling:rattus':      10, 'race_halfling:cervidae':     10,
  'race_halfling:thieves_guild': 5,

  // Gnome: tinkerers, scholarly
  'race_gnome:the_academy':    10, 'race_gnome:strathmoor':      5,

  // Saurian: hated by most factions (per race description)
  'race_saurian:the_order':   -10, 'race_saurian:the_church':   -10,
  'race_saurian:strathmoor':  -10, 'race_saurian:rattus':        10,
  'race_saurian:arachnids':    5,  'race_saurian:kobold':         5,
};

// ── Store ─────────────────────────────────────────────────────────────────────
export const useStore = create((set, get) => ({
  factions: FACTIONS,
  relationships: RELATIONSHIPS,
  classes: CLASSES,
  classOffsets: CLASS_OFFSETS,

  selection: new Set(),
  modalFactionId: null,
  showClassModal: false,

  // ── Factions ───────────────────────────────────────────────────────────────
  addFaction: (overrides = {}) => set(state => {
    const f = mkFaction(overrides);
    const newRels = { ...state.relationships };
    for (const existing of state.factions) {
      newRels[`${f.id}:${existing.id}`] = mkRel(0);
      newRels[`${existing.id}:${f.id}`] = mkRel(0);
    }
    return { factions: [...state.factions, f], relationships: newRels };
  }),

  updateFaction: (id, updates) => set(state => ({
    factions: state.factions.map(f => f.id === id ? { ...f, ...updates } : f),
  })),

  deleteFaction: (id) => set(state => {
    const newRels = { ...state.relationships };
    for (const k of Object.keys(newRels)) {
      if (k.startsWith(id + ':') || k.endsWith(':' + id)) delete newRels[k];
    }
    const newSel = new Set([...state.selection].filter(k => !k.startsWith(id + ':') && !k.endsWith(':' + id)));
    const newOffsets = { ...state.classOffsets };
    for (const k of Object.keys(newOffsets)) {
      if (k.endsWith(':' + id)) delete newOffsets[k];
    }
    return { factions: state.factions.filter(f => f.id !== id), relationships: newRels, selection: newSel, classOffsets: newOffsets };
  }),

  // ── Relationships ──────────────────────────────────────────────────────────
  updateRel: (key, updates) => set(state => ({
    relationships: { ...state.relationships, [key]: { ...(state.relationships[key] || mkRel()), ...updates } },
  })),

  bulkSetStanding: (keys, value) => set(state => {
    const r = { ...state.relationships };
    for (const k of keys) r[k] = { ...(r[k] || mkRel()), initial_standing: clampStanding(value) };
    return { relationships: r };
  }),

  bulkDelta: (keys, delta) => set(state => {
    const r = { ...state.relationships };
    for (const k of keys) {
      const cur = r[k]?.initial_standing ?? 0;
      r[k] = { ...(r[k] || mkRel()), initial_standing: clampStanding(cur + delta) };
    }
    return { relationships: r };
  }),

  bulkSetAoS: (keys, value) => set(state => {
    const r = { ...state.relationships };
    for (const k of keys) r[k] = { ...(r[k] || mkRel()), attack_on_sight: value };
    return { relationships: r };
  }),

  mirrorSelected: (keys) => set(state => {
    const r = { ...state.relationships };
    for (const k of keys) {
      const [a, b] = k.split(':');
      if (a !== b) r[`${b}:${a}`] = { ...(r[k] || mkRel()) };
    }
    return { relationships: r };
  }),

  // ── Selection ──────────────────────────────────────────────────────────────
  setSelection: (keys) => set({ selection: new Set(keys) }),

  toggleCell: (key, additive) => set(state => {
    if (!additive) {
      const solo = state.selection.size === 1 && state.selection.has(key);
      return { selection: solo ? new Set() : new Set([key]) };
    }
    const s = new Set(state.selection);
    s.has(key) ? s.delete(key) : s.add(key);
    return { selection: s };
  }),

  selectRow: (rowId) => set(state => {
    const ids = state.factions.map(f => f.id);
    return { selection: new Set(ids.filter(id => id !== rowId).map(id => `${rowId}:${id}`)) };
  }),

  selectCol: (colId) => set(state => {
    const ids = state.factions.map(f => f.id);
    return { selection: new Set(ids.filter(id => id !== colId).map(id => `${id}:${colId}`)) };
  }),

  selectAll: () => set(state => {
    const ids = state.factions.map(f => f.id);
    const keys = [];
    for (const a of ids) for (const b of ids) if (a !== b) keys.push(`${a}:${b}`);
    return { selection: new Set(keys) };
  }),

  clearSelection: () => set({ selection: new Set() }),

  // ── Modals ─────────────────────────────────────────────────────────────────
  openFactionModal: (id) => set({ modalFactionId: id }),
  closeFactionModal: () => set({ modalFactionId: null }),
  openClassModal: () => set({ showClassModal: true }),
  closeClassModal: () => set({ showClassModal: false }),

  // ── Classes ────────────────────────────────────────────────────────────────
  addClass: (name, color) => set(state => ({
    classes: [...state.classes, { id: generateId(name), name, color: color || '#888888' }],
  })),
  updateClass: (id, updates) => set(state => ({
    classes: state.classes.map(c => c.id === id ? { ...c, ...updates } : c),
  })),
  deleteClass: (id) => set(state => {
    const o = { ...state.classOffsets };
    for (const k of Object.keys(o)) if (k.startsWith(id + ':')) delete o[k];
    return { classes: state.classes.filter(c => c.id !== id), classOffsets: o };
  }),
  setClassOffset: (classId, factionId, offset) => set(state => {
    const o = { ...state.classOffsets };
    const k = `${classId}:${factionId}`;
    if (offset === 0) delete o[k]; else o[k] = offset;
    return { classOffsets: o };
  }),

  // ── Import / Export ────────────────────────────────────────────────────────
  exportJson: () => {
    const { factions, relationships, classes, classOffsets } = get();
    const data = {
      schema_version: '1.1',
      factions,
      relationships: Object.entries(relationships).map(([k, rel]) => {
        const [faction_a, faction_b] = k.split(':');
        return { faction_a, faction_b, ...rel };
      }),
      classes,
      class_standing_offsets: Object.entries(classOffsets).map(([k, offset]) => {
        const [class_id, faction_id] = k.split(':');
        return { class_id, faction_id, offset };
      }),
    };
    downloadJson(data);
  },

  importJson: (data) => {
    const rels = {};
    for (const r of data.relationships || []) {
      const { faction_a, faction_b, ...rest } = r;
      rels[`${faction_a}:${faction_b}`] = rest;
    }
    const offsets = {};
    for (const co of data.class_standing_offsets || []) {
      offsets[`${co.class_id}:${co.faction_id}`] = co.offset;
    }
    set({ factions: data.factions || [], relationships: rels, classes: data.classes || [], classOffsets: offsets, selection: new Set() });
  },
}));
