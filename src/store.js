import { create } from 'zustand';
import { generateId, clampStanding, downloadJson } from './utils';

function mkFaction(overrides = {}) {
  return {
    id: generateId(overrides.name || 'faction'),
    name: 'New Faction',
    color: '#888888',
    modifier: null,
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
  return 0;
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

// ── Classes (source: character.rs Class enum) ─────────────────────────────────
// faction_id = the player faction this class belongs to (factions.rs player_faction_for_class)
const CLASSES = [
  { id: 'warrior',      name: 'Warrior',      color: '#c0392b', faction_id: 'the_order'        },
  { id: 'cleric',       name: 'Cleric',        color: '#f0d060', faction_id: 'the_church'       },
  { id: 'paladin',      name: 'Paladin',       color: '#e8d44d', faction_id: 'the_order'        },
  { id: 'ranger',       name: 'Ranger',        color: '#27ae60', faction_id: 'strathmoor'       },
  { id: 'shadowknight', name: 'Shadow Knight', color: '#8e44ad', faction_id: 'dark_brotherhood' },
  { id: 'druid',        name: 'Druid',         color: '#1abc9c', faction_id: 'strathmoor'       },
  { id: 'monk',         name: 'Monk',          color: '#e67e22', faction_id: 'the_hermitage'    },
  { id: 'bard',         name: 'Bard',          color: '#e91e8c', faction_id: 'the_wanderers'    },
  { id: 'rogue',        name: 'Rogue',         color: '#2c3e50', faction_id: 'thieves_guild'    },
  { id: 'shaman',       name: 'Shaman',        color: '#16a085', faction_id: 'strathmoor'       },
  { id: 'necromancer',  name: 'Necromancer',   color: '#6c3483', faction_id: 'dark_brotherhood' },
  { id: 'wizard',       name: 'Wizard',        color: '#2980b9', faction_id: 'the_academy'      },
  { id: 'magician',     name: 'Magician',      color: '#d35400', faction_id: 'the_academy'      },
  { id: 'enchanter',    name: 'Enchanter',     color: '#9b59b6', faction_id: 'the_academy'      },
];

// ── Races (source: character.rs Race enum) ────────────────────────────────────
const RACES = [
  { id: 'human',    name: 'Human',    color: '#95a5a6', description: 'Balanced in all attributes, widest class selection.' },
  { id: 'woodelf',  name: 'Wood Elf', color: '#5dbb63', description: 'Swift forest hunter. High AGI, fragile CON.' },
  { id: 'highelf',  name: 'High Elf', color: '#a8c8ff', description: 'Ancient and wise. Excels at divine and arcane magic.' },
  { id: 'darkelf',  name: 'Dark Elf', color: '#8e44ad', description: 'Masters of shadow and arcane. Reviled by most factions.' },
  { id: 'halfelf',  name: 'Half Elf', color: '#78d6c8', description: 'Versatile wanderers bridging elven grace and human ambition.' },
  { id: 'dwarf',    name: 'Dwarf',    color: '#b7950b', description: 'Stout warriors. Unmatched stamina and divine favor.' },
  { id: 'troll',    name: 'Troll',    color: '#58d68d', description: 'Massive regenerating brutes. Fearsome in melee.' },
  { id: 'ogre',     name: 'Ogre',     color: '#e74c3c', description: 'Unstoppable juggernauts. Natural armor, cannot be stunned.' },
  { id: 'halfling', name: 'Halfling', color: '#f4d03f', description: 'Small and nimble. High dodge and a lucky streak.' },
  { id: 'gnome',    name: 'Gnome',    color: '#f39c12', description: 'Clever tinkerers with an affinity for arcane and divine magic.' },
  { id: 'saurian',  name: 'Saurian',  color: '#1abc9c', description: 'Reptilian hunters. Natural armor, regeneration, ultravision. Hated by most.' },
];

// ── Monsters (source: enemy.rs, dungeon.rs) ───────────────────────────────────
// Each monster belongs to a faction; this drives which factions appear when
// players encounter them. faction_id ties into the Faction matrix.
const MONSTERS = [
  // Well Dungeon
  { id: 'spider',         name: 'Spider',         faction_id: 'arachnids', color: '#556b2f', zone: 'Well Dungeon',       xp: 15,  hp: 12,  damage: '1d4',  ai_tier: 'Wanderer', size: 'Small',  notes: '' },
  { id: 'goblin',         name: 'Goblin',          faction_id: 'greenskins', color: '#4a8b2a', zone: 'Well Dungeon',       xp: 25,  hp: 20,  damage: '1d6',  ai_tier: 'Wanderer', size: 'Small',  notes: '' },
  { id: 'giant_spider',   name: 'Giant Spider',    faction_id: 'arachnids', color: '#3a5a1a', zone: 'Well Dungeon',       xp: 30,  hp: 30,  damage: '1d8',  ai_tier: 'Hunter',   size: 'Medium', notes: '' },
  { id: 'orc',            name: 'Orc',             faction_id: 'greenskins', color: '#5a7a2a', zone: 'Well Dungeon',       xp: 50,  hp: 45,  damage: '2d6',  ai_tier: 'Hunter',   size: 'Medium', notes: '' },
  // Northern Hills
  { id: 'timber_wolf',    name: 'Timber Wolf',     faction_id: 'canis',     color: '#8a9aaa', zone: 'Northern Hills',    xp: 20,  hp: 18,  damage: '1d6',  ai_tier: 'Hunter',   size: 'Medium', notes: '' },
  { id: 'dire_wolf',      name: 'Dire Wolf',       faction_id: 'canis',     color: '#5a7a9a', zone: 'Northern Hills',    xp: 40,  hp: 40,  damage: '2d6',  ai_tier: 'Hunter',   size: 'Large',  notes: '' },
  { id: 'bandit',         name: 'Bandit',          faction_id: 'brigands',  color: '#c0392b', zone: 'Northern Hills',    xp: 35,  hp: 25,  damage: '1d8',  ai_tier: 'Hunter',   size: 'Medium', notes: '' },
  { id: 'goblin_scout',   name: 'Goblin Scout',    faction_id: 'greenskins', color: '#6aab4a', zone: 'Northern Hills',    xp: 20,  hp: 15,  damage: '1d4',  ai_tier: 'Wanderer', size: 'Small',  notes: '' },
  // Grimstone Caverns
  { id: 'rat',            name: 'Rat',             faction_id: 'rattus',    color: '#9c7a4f', zone: 'Grimstone Caverns', xp: 10,  hp: 8,   damage: '1d3',  ai_tier: 'Wanderer', size: 'Small',  notes: '' },
  { id: 'bat',            name: 'Bat',             faction_id: 'vampyrus',  color: '#7a5a9a', zone: 'Grimstone Caverns', xp: 12,  hp: 6,   damage: '1d3',  ai_tier: 'Wanderer', size: 'Small',  notes: '' },
  { id: 'giant_rat',      name: 'Giant Rat',       faction_id: 'rattus',    color: '#7a5a3a', zone: 'Grimstone Caverns', xp: 18,  hp: 18,  damage: '1d6',  ai_tier: 'Hunter',   size: 'Small',  notes: '' },
  { id: 'kobold',         name: 'Kobold',          faction_id: 'kobold',    color: '#b58a14', zone: 'Grimstone Caverns', xp: 20,  hp: 20,  damage: '1d6',  ai_tier: 'Wanderer', size: 'Small',  notes: '' },
  { id: 'giant_bat',      name: 'Giant Bat',       faction_id: 'vampyrus',  color: '#5a3d7a', zone: 'Grimstone Caverns', xp: 28,  hp: 28,  damage: '1d6',  ai_tier: 'Hunter',   size: 'Medium', notes: '' },
  { id: 'kobold_warrior', name: 'Kobold Warrior',  faction_id: 'kobold',    color: '#d4aa24', zone: 'Grimstone Caverns', xp: 35,  hp: 35,  damage: '1d8',  ai_tier: 'Hunter',   size: 'Small',  notes: '' },
  { id: 'cave_bear',      name: 'Cave Bear',       faction_id: 'ursus',     color: '#8a5a3a', zone: 'Grimstone Caverns', xp: 60,  hp: 60,  damage: '2d6',  ai_tier: 'Hunter',   size: 'Large',  notes: '' },
  { id: 'kobold_brute',   name: 'Kobold Brute',    faction_id: 'kobold',    color: '#f4ca34', zone: 'Grimstone Caverns', xp: 50,  hp: 50,  damage: '2d8',  ai_tier: 'Hunter',   size: 'Medium', notes: '' },
  { id: 'cave_troll',     name: 'Cave Troll',      faction_id: 'greenskins', color: '#58d68d', zone: 'Grimstone Caverns', xp: 100, hp: 80,  damage: '2d10', ai_tier: 'Hunter',   size: 'Large',  notes: '' },
  // Dungeon Boss
  { id: 'lich_king',      name: 'Lich King',       faction_id: 'vampyrus',  color: '#c850dc', zone: 'Dungeon Boss',      xp: 500, hp: 120, damage: '3d8',  ai_tier: 'Hunter',   size: 'Large',  notes: 'Boss — floor 5. Uses FactionId::Vampyrus per spawn_boss().' },
  // Ghost Dungeon (Undead — spawn_ghost_dungeon_enemies)
  { id: 'shade',          name: 'Shade',           faction_id: 'undead',    color: '#b4b9f0', zone: 'Ghost Dungeon',     xp: 20,  hp: 10,  damage: '1d4',  ai_tier: 'Wanderer', size: 'Small',  notes: 'Ghost dungeon floor 1-2' },
  { id: 'wraith',         name: 'Wraith',          faction_id: 'undead',    color: '#9baff8', zone: 'Ghost Dungeon',     xp: 35,  hp: 24,  damage: '1d6',  ai_tier: 'Hunter',   size: 'Medium', notes: 'Ghost dungeon floor 1-2' },
  { id: 'specter',        name: 'Specter',         faction_id: 'undead',    color: '#c8a0f8', zone: 'Ghost Dungeon',     xp: 55,  hp: 40,  damage: '2d4',  ai_tier: 'Hunter',   size: 'Medium', notes: 'Ghost dungeon floor 1-2' },
  { id: 'dire_shade',     name: 'Dire Shade',      faction_id: 'undead',    color: '#969be6', zone: 'Ghost Dungeon',     xp: 45,  hp: 22,  damage: '2d4',  ai_tier: 'Hunter',   size: 'Small',  notes: 'Ghost dungeon floor 3+' },
  { id: 'death_wraith',   name: 'Death Wraith',    faction_id: 'undead',    color: '#7891f8', zone: 'Ghost Dungeon',     xp: 80,  hp: 50,  damage: '2d6',  ai_tier: 'Hunter',   size: 'Medium', notes: 'Ghost dungeon floor 3+' },
  { id: 'fell_specter',   name: 'Fell Specter',    faction_id: 'undead',    color: '#dc8cf8', zone: 'Ghost Dungeon',     xp: 120, hp: 75,  damage: '3d4',  ai_tier: 'Hunter',   size: 'Large',  notes: 'Ghost dungeon floor 3+' },
  // Other
  { id: 'mimic',          name: 'Mimic',           faction_id: 'greenskins', color: '#d2af37', zone: 'Any Dungeon',       xp: 150, hp: 40,  damage: '2d6',  ai_tier: 'Hunter',   size: 'Medium', notes: 'Disguised as a chest. Faction per spawn_mimic_at().' },
];

// ── Class standing offsets ─────────────────────────────────────────────────────
// Source: factions.rs (apply_nature_class_bonus, disposition values)
// offset > 0: this class starts more friendly with that faction
// offset < 0: starts more hostile
const CLASS_OFFSETS = {
  // Paladin: holy warrior
  'paladin:undead':          -20, 'paladin:vampyrus':        -10,
  'paladin:strathmoor':       10, 'paladin:the_church':       15,
  'paladin:dark_brotherhood': -15,

  // Cleric: divine healer, hates undead
  'cleric:undead':           -20, 'cleric:vampyrus':          -10,
  'cleric:the_church':        20, 'cleric:dark_brotherhood':  -15,
  'cleric:strathmoor':        10,

  // Ranger: nature affinity (+30 from apply_nature_class_bonus)
  'ranger:canis':             30, 'ranger:ursus':             30,
  'ranger:rattus':            30, 'ranger:cervidae':          30,
  'ranger:strathmoor':        20, 'ranger:vampyrus':          10,
  'ranger:dark_brotherhood':  -10,

  // Shadow Knight: dark magic
  'shadowknight:undead':      30, 'shadowknight:dark_brotherhood': 20,
  'shadowknight:vampyrus':    15, 'shadowknight:the_church':  -15,
  'shadowknight:strathmoor':  -10,

  // Druid: deep nature bond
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

  // Rogue: criminal underworld
  'rogue:thieves_guild':      20, 'rogue:brigands':           15,
  'rogue:rattus':             10, 'rogue:the_order':          -10,
  'rogue:the_church':        -10,

  // Shaman: spirit animals
  'shaman:canis':             30, 'shaman:ursus':             30,
  'shaman:rattus':            30, 'shaman:cervidae':          30,
  'shaman:strathmoor':        15, 'shaman:undead':            -10,

  // Necromancer: master of undead
  'necromancer:undead':       40, 'necromancer:dark_brotherhood': 20,
  'necromancer:vampyrus':     20, 'necromancer:strathmoor':   -20,
  'necromancer:the_church':   -20, 'necromancer:canis':        -10,

  // Wizard: scholarly
  'wizard:the_academy':       15, 'wizard:strathmoor':         5,
  'wizard:dark_brotherhood':  -10,

  // Magician: elemental summoner
  'magician:the_academy':     15, 'magician:strathmoor':       5,

  // Enchanter: mind magic
  'enchanter:vampyrus':       15, 'enchanter:undead':           5,
  'enchanter:the_academy':    15,
};

// ── Race standing offsets ─────────────────────────────────────────────────────
// Source: factions.rs disposition constants (racial starting reputation)
const RACE_OFFSETS = {
  // Human: broadly accepted
  // (no significant offsets — Human is the neutral baseline)

  // Wood Elf: forest native
  'woodelf:strathmoor':  20, 'woodelf:canis':        15,
  'woodelf:cervidae':    15, 'woodelf:greenskins':   -10,

  // High Elf: ancient and refined
  'highelf:strathmoor':  15, 'highelf:the_academy':  10,
  'highelf:greenskins':  -10, 'highelf:dark_brotherhood': -10,

  // Dark Elf: reviled by most
  'darkelf:undead':       15, 'darkelf:dark_brotherhood': 10,
  'darkelf:strathmoor':  -20, 'darkelf:the_church':   -15,
  'darkelf:the_order':   -10, 'darkelf:canis':         -5,

  // Half Elf: adaptable
  'halfelf:strathmoor':   10,

  // Dwarf: ancient enmity with greenskins/kobolds
  'dwarf:greenskins':    -15, 'dwarf:kobold':         -10,
  'dwarf:the_order':      10, 'dwarf:undead':         -10,

  // Troll: feared by most, allied with greenskins
  'troll:greenskins':     10, 'troll:kobold':          5,
  'troll:the_order':     -10, 'troll:the_church':     -10,

  // Ogre: brute force, greenskin alliance
  'ogre:greenskins':      10, 'ogre:the_order':       -10,
  'ogre:the_church':     -10,

  // Halfling: gentle folk
  'halfling:rattus':      10, 'halfling:cervidae':     10,
  'halfling:thieves_guild': 5,

  // Gnome: tinkerers, scholarly
  'gnome:the_academy':    10, 'gnome:strathmoor':      5,

  // Saurian: hated by most factions
  'saurian:the_order':   -10, 'saurian:the_church':   -10,
  'saurian:strathmoor':  -10, 'saurian:rattus':        10,
  'saurian:arachnids':    5,  'saurian:kobold':         5,
};

// ── Store ─────────────────────────────────────────────────────────────────────
export const useStore = create((set, get) => ({
  factions: FACTIONS,
  relationships: RELATIONSHIPS,
  classes: CLASSES,
  classOffsets: CLASS_OFFSETS,
  races: RACES,
  raceOffsets: RACE_OFFSETS,
  monsters: MONSTERS,

  selection: new Set(),
  modalFactionId: null,
  showClassModal: false,
  showMonsterModal: false,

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
    const newClassOffsets = { ...state.classOffsets };
    for (const k of Object.keys(newClassOffsets)) {
      if (k.endsWith(':' + id)) delete newClassOffsets[k];
    }
    const newRaceOffsets = { ...state.raceOffsets };
    for (const k of Object.keys(newRaceOffsets)) {
      if (k.endsWith(':' + id)) delete newRaceOffsets[k];
    }
    return {
      factions: state.factions.filter(f => f.id !== id),
      relationships: newRels,
      selection: newSel,
      classOffsets: newClassOffsets,
      raceOffsets: newRaceOffsets,
    };
  }),

  // Duplicate a faction inline (inserted immediately after the source) with all
  // relationships copied. Returns the new faction id.
  duplicateFaction: (sourceId, modifier) => {
    let newId;
    set(state => {
      const idx = state.factions.findIndex(f => f.id === sourceId);
      if (idx === -1) return state;
      const src = state.factions[idx];
      // Strip any existing modifier suffix so we always build from the base name.
      const baseName = src.modifier
        ? src.name.replace(/ \([^)]+\)$/, '')
        : src.name;
      newId = generateId(`${baseName}_${modifier}`);
      const newFaction = {
        ...src,
        id: newId,
        name: `${baseName} (${modifier})`,
        modifier,
      };
      // Copy relationships: source→others and others→source
      const newRels = { ...state.relationships };
      for (const existing of state.factions) {
        const srcToOther = state.relationships[`${sourceId}:${existing.id}`];
        const otherToSrc = state.relationships[`${existing.id}:${sourceId}`];
        newRels[`${newId}:${existing.id}`] = srcToOther ? { ...srcToOther } : mkRel(0);
        newRels[`${existing.id}:${newId}`] = otherToSrc ? { ...otherToSrc } : mkRel(0);
      }
      // Self-relationship pair between new and source
      const srcRel = state.relationships[`${sourceId}:${sourceId}`];
      newRels[`${newId}:${sourceId}`] = srcRel ? { ...srcRel } : mkRel(0);
      newRels[`${sourceId}:${newId}`] = srcRel ? { ...srcRel } : mkRel(0);
      newRels[`${newId}:${newId}`] = mkRel(0);

      const factions = [
        ...state.factions.slice(0, idx + 1),
        newFaction,
        ...state.factions.slice(idx + 1),
      ];
      return { factions, relationships: newRels };
    });
    return newId;
  },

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
  openMonsterModal: () => set({ showMonsterModal: true }),
  closeMonsterModal: () => set({ showMonsterModal: false }),

  // ── Classes ────────────────────────────────────────────────────────────────
  addClass: (name, color, faction_id = '') => set(state => ({
    classes: [...state.classes, { id: generateId(name), name, color: color || '#888888', faction_id }],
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

  // ── Races ──────────────────────────────────────────────────────────────────
  addRace: (overrides = {}) => set(state => ({
    races: [...state.races, { id: generateId(overrides.name || 'race'), name: 'New Race', color: '#888888', description: '', ...overrides }],
  })),
  updateRace: (id, updates) => set(state => ({
    races: state.races.map(r => r.id === id ? { ...r, ...updates } : r),
  })),
  deleteRace: (id) => set(state => {
    const o = { ...state.raceOffsets };
    for (const k of Object.keys(o)) if (k.startsWith(id + ':')) delete o[k];
    return { races: state.races.filter(r => r.id !== id), raceOffsets: o };
  }),
  setRaceOffset: (raceId, factionId, offset) => set(state => {
    const o = { ...state.raceOffsets };
    const k = `${raceId}:${factionId}`;
    if (offset === 0) delete o[k]; else o[k] = offset;
    return { raceOffsets: o };
  }),

  // ── Monsters ───────────────────────────────────────────────────────────────
  addMonster: (overrides = {}) => set(state => ({
    monsters: [...state.monsters, {
      id: generateId(overrides.name || 'monster'),
      name: 'New Monster',
      faction_id: '',
      color: '#888888',
      zone: '',
      xp: 0,
      hp: 10,
      damage: '1d6',
      ai_tier: 'Wanderer',
      size: 'Medium',
      modifier: null,
      notes: '',
      ...overrides,
    }],
  })),
  updateMonster: (id, updates) => set(state => ({
    monsters: state.monsters.map(m => m.id === id ? { ...m, ...updates } : m),
  })),
  deleteMonster: (id) => set(state => ({
    monsters: state.monsters.filter(m => m.id !== id),
  })),

  // Duplicate a monster inline (inserted immediately after the source) with no modifier set.
  // Returns the new monster's id so the caller can trigger the modifier picker.
  duplicateMonster: (sourceId) => {
    let newId;
    set(state => {
      const idx = state.monsters.findIndex(m => m.id === sourceId);
      if (idx === -1) return state;
      const src = state.monsters[idx];
      newId = generateId(src.name);
      const clone = { ...src, id: newId, modifier: null };
      const monsters = [
        ...state.monsters.slice(0, idx + 1),
        clone,
        ...state.monsters.slice(idx + 1),
      ];
      return { monsters };
    });
    return newId;
  },

  // ── Import / Export ────────────────────────────────────────────────────────
  exportJson: () => {
    const { factions, relationships, monsters } = get();
    const data = {
      schema_version: '3.0',
      factions: factions.map(({ id, name, color, modifier }) => ({
        id, name, color,
        ...(modifier ? { modifier } : {}),
      })),
      relationships: Object.entries(relationships).map(([k, rel]) => {
        const [faction_a, faction_b] = k.split(':');
        return { faction_a, faction_b, initial_standing: rel.initial_standing, attack_on_sight: rel.attack_on_sight };
      }),
      monsters: monsters.map(m => ({
        id: m.id,
        name: m.name,
        faction_id: m.faction_id,
        color: m.color,
        zone: m.zone,
        xp: m.xp,
        hp: m.hp,
        damage: m.damage,
        ai_tier: m.ai_tier,
        size: m.size,
        ...(m.modifier ? { modifier: m.modifier } : {}),
      })),
    };
    downloadJson(data);
  },

  // Full replace import — replaces everything.
  importJson: (data) => {
    const rels = {};
    for (const r of data.relationships || []) {
      const { faction_a, faction_b, ...rest } = r;
      rels[`${faction_a}:${faction_b}`] = rest;
    }
    const classOffsets = {};
    for (const co of data.class_standing_offsets || []) {
      classOffsets[`${co.class_id}:${co.faction_id}`] = co.offset;
    }
    // Support v1.1 exports that stored races inside classes[]
    let classes = (data.classes || []).filter(c => !c.id.startsWith('race_'));
    let races = data.races || [];
    if (races.length === 0) {
      // Migrate old race_* class entries to race entries
      const oldRaces = (data.classes || []).filter(c => c.id.startsWith('race_'));
      races = oldRaces.map(r => ({ ...r, id: r.id.replace(/^race_/, ''), description: '' }));
    }
    const raceOffsets = {};
    for (const ro of data.race_standing_offsets || []) {
      raceOffsets[`${ro.race_id}:${ro.faction_id}`] = ro.offset;
    }
    set({
      factions: data.factions || [],
      relationships: rels,
      classes,
      classOffsets,
      races,
      raceOffsets,
      monsters: data.monsters || [],
      selection: new Set(),
    });
  },

  // Merge import — preserves existing relationship edits, adds/updates metadata.
  // Use this when importing a fresh TF data export to pick up new monsters/factions
  // without losing standing values you've customized.
  mergeTFData: (data) => set(state => {
    // Factions: update metadata, add new ones, preserve existing relationships
    const factionMap = Object.fromEntries(state.factions.map(f => [f.id, f]));
    for (const f of data.factions || []) {
      if (factionMap[f.id]) {
        // Update metadata only, not relationship values
        factionMap[f.id] = { ...factionMap[f.id], name: f.name, color: f.color,
          always_aggressive: f.always_aggressive ?? factionMap[f.id].always_aggressive,
          passive_threshold: f.passive_threshold ?? factionMap[f.id].passive_threshold,
          aggressive_threshold: f.aggressive_threshold ?? factionMap[f.id].aggressive_threshold,
        };
      } else {
        factionMap[f.id] = mkFaction(f);
      }
    }
    const newFactions = Object.values(factionMap);

    // Relationships: add new pairs at TF default; never overwrite existing edits
    const newRels = { ...state.relationships };
    for (const r of data.relationships || []) {
      const key = `${r.faction_a}:${r.faction_b}`;
      if (!newRels[key]) {
        const { faction_a, faction_b, ...rest } = r;
        newRels[key] = rest;
      }
    }
    // Ensure all new faction pairs have an entry
    for (const a of newFactions) {
      for (const b of newFactions) {
        if (a.id === b.id) continue;
        const key = `${a.id}:${b.id}`;
        if (!newRels[key]) newRels[key] = mkRel(0);
      }
    }

    // Classes, Races, Monsters: upsert by id
    const mergeById = (existing, incoming) => {
      const map = Object.fromEntries(existing.map(x => [x.id, x]));
      for (const item of incoming || []) {
        map[item.id] = item.id in map ? { ...map[item.id], ...item } : item;
      }
      return Object.values(map);
    };

    return {
      factions: newFactions,
      relationships: newRels,
      classes: mergeById(state.classes, data.classes),
      races: mergeById(state.races, data.races),
      monsters: mergeById(state.monsters, data.monsters),
    };
  }),
}));
