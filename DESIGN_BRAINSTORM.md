# Affinatrix — Faction Relationship Tool: Design Brainstorm

## What We're Building

A graphical authoring tool for a game with **classes**, **factions**, and **monsters**. The tool lets a designer:
1. Create factions (groups that monsters and player classes belong to)
2. Define pairwise standing between factions — the initial baseline the game starts from
3. Configure how standing changes in response to events (attacks, kills, quests)
4. Configure how standing maps to in-game behavior: passive, aggressive, or flee
5. Handle edge cases: always-aggressive monsters, level-aware cowardice, enrage
6. Export everything as JSON consumed by the game engine at runtime

### Key Domain Clarifications

**Standing is dynamic.** The matrix authors the *initial* standing — the game engine tracks the live value during play. A rat starts at 0 (neutral) toward the player; after the player kills a rat, the Rat Faction's standing drops, and subsequent rats become aggressive. The tool does not track runtime state — it authors the starting conditions and the rules that govern change.

**Behaviors reduce to three.** We don't need "Assist" or "Trade" as primary behaviors. The question the game asks each frame is:
- **PASSIVE** — ignore the player, go about business
- **AGGRESSIVE** — pursue and attack
- **FLEE** — run away

Everything else (aggro range, enrage, numbers advantage) is a modifier that tips the balance between these three.

**Always-aggressive is a first-class concept.** Many monsters (wolves, demons, undead) attack regardless of standing. They have no passive state — the standing system simply doesn't apply to them. The tool needs an explicit `always_aggressive` flag so the game can skip the standing lookup entirely.

**Level matters for flee.** Weaker monsters have a cowardice rating that, combined with the level gap between the monster and the player, determines whether they flee rather than fight. A rat might be hostile toward the player but still flee if the player is 10 levels higher.

---

## Core Data Model

### Per-Faction (intrinsic properties — what makes this faction tick)

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique key, e.g. `rat_faction` |
| `name` | string | Display name |
| `color` | hex | UI color, also used for in-game indicators |
| `always_aggressive` | bool | If true, skip standing check — always attack |
| `base_aggression` | 0–100 | Willingness to attack near-standing threshold |
| `cowardice` | 0–100 | Flee pressure when outmatched; 0 = brave, 100 = very skittish |
| `level_flee_multiplier` | float | How much level gap amplifies cowardice (e.g. 1.5 = each level above self adds 1.5× flee pressure) |
| `numbers_boldness` | float | If self_count / enemy_count > this ratio, aggression bonus applies |
| `aggression_bonus` | int | Added to effective standing when numbers advantage is met |
| `enrage_hits` | int | Number of hits received before locking into AGGRESSIVE regardless of standing |
| `grudge_decay_turns` | int | How many turns before a standing-change event fades back toward baseline |
| `standing_change_on_hit` | int | How much standing drops when a member of this faction is attacked (e.g. -15) |
| `standing_change_on_kill` | int | How much standing drops when a member is killed (e.g. -40) |

### Per-Pair Relationship (the matrix cells)

| Field | Type | Description |
|-------|------|-------------|
| `faction_a` | string | Source faction ID |
| `faction_b` | string | Target faction ID |
| `initial_standing` | -100 to +100 | The cold baseline standing A has toward B at game start |
| `passive_threshold` | int | Standing above this → PASSIVE (e.g. -10) |
| `aggressive_threshold` | int | Standing below this → AGGRESSIVE (e.g. -30) |
| `flee_threshold` | int | Standing below this AND cowardice check passes → FLEE (e.g. -70) |
| `attack_on_sight` | bool | Overrides passive_threshold — always attacks if in FOV regardless of standing |
| `notes` | string | Designer notes |

**Behavior band (derived from thresholds):**
```
standing > passive_threshold          → PASSIVE
passive_threshold ≥ standing ≥ aggressive_threshold  → WARY (don't attack, don't flee)
aggressive_threshold > standing ≥ flee_threshold     → AGGRESSIVE
flee_threshold > standing                            → FLEE (before level check)
```
Level check runs on top: even in AGGRESSIVE band, if `(player_level - monster_level) * level_flee_multiplier > cowardice_threshold`, behavior escalates to FLEE.

### Class Standing Offsets (optional layer)
Player classes can have standing bonuses or penalties with certain factions that shift their personal initial standing without changing the global baseline. Example: a Ranger class gets +20 standing with animal factions; a Necromancer gets -30 with undead-fearing factions.

---

## Approach A: Scalar Standing Matrix + Behavior Thresholds

**The idea:** Each cell in the matrix holds a single `initial_standing` score (-100 to +100). Each faction has a behavior profile with threshold sliders that define where PASSIVE/WARY/AGGRESSIVE/FLEE bands begin. The game engine tracks the live standing value; the tool authors the rules.

```
Initial Standing (A's view of B):

              Player  Rats  Wolves  Undead  Guard
Player         —       0     -20    -100    +80
Rats           0       —     -30     n/a    -10
Wolves        -20      —      —      n/a    -30
Undead        [always_aggressive=true — standing irrelevant]
Guard         +80      0     -10    -100     —
```

Wolves start at -20 toward the player (wary), but their `aggressive_threshold` is -30 and `passive_threshold` is -10, so they're already in the WARY band — one bad interaction tips them over.

Rats start at 0 (passive). Standing drops by -15 per hit. After 2 hits they cross into WARY, after 3 they're AGGRESSIVE.

Undead have `always_aggressive=true` — the whole row is irrelevant.

**UI:** Spreadsheet grid. Cells are color-coded by the band the initial standing falls into (green=passive, yellow=wary, orange=aggressive, red=flee, gray=always-hostile). Click a cell → slider for initial standing + attack_on_sight checkbox + notes. Faction profile panel edits thresholds and per-faction modifiers.

**Pros:**
- Immediately legible — scan the whole relationship space at once
- Initial standing is intuitive: "Rats are at 0 (neutral) toward the player"
- Color-coded cells make outliers obvious
- Event deltas are per-faction, not per-pair — easy to author once and forget
- Always-aggressive flag is visually distinct (grayed out in matrix)
- Simple JSON: two arrays, no logic expressions

**Cons:**
- Threshold bands are global per-pair, not contextual — can't say "aggressive only during night"
- Asymmetry (A's standing toward B ≠ B's toward A) requires two cells; easy to leave one undefined
- Standing-change events are per-faction, not per-pair — can't say "Orcs react more strongly to Elf attacks than Guard attacks"
- Cliff-edge behavior change when standing crosses a threshold (mitigated by keeping bands narrow for cowardly factions)

**Best for:** This project. Matches the rat example exactly. Fast to author and easy to reason about.

---

## Approach B: Two-Axis Disposition (Threat + Hostility)

**The idea:** Replace the scalar with two independent axes per pair:
- **Hostility** (-100 to +100): how much faction A dislikes B. Drives attack/passive.
- **Threat** (0–100): how dangerous faction A perceives B to be. Drives flee.

Behavior derivation:
```
if always_aggressive → AGGRESSIVE
if Hostility > passive_threshold AND Threat < flee_threshold → PASSIVE
if Threat > flee_threshold AND cowardice check → FLEE
if Hostility < aggressive_threshold → AGGRESSIVE
else → WARY
```

This separates two ideas that Approach A conflates: a rat at standing -80 might be hostile AND fleeing; which wins? In Approach B, Threat drives the flee decision independently of Hostility.

Being attacked: Hostility drops (more hostile). Taking massive damage: Threat rises (monster realizes it's outmatched).

**UI:** Each matrix cell shows two small bars (H and T). Click to open a panel with two sliders. The behavior preview in the panel derives the output state.

**Pros:**
- Naturally separates "wants to fight you" from "is afraid of you"
- Threat rising from damage is more intuitive than standing dropping below flee threshold
- Level gap can directly affect Threat axis rather than being a separate calculation
- Flee behavior is better motivated — monster isn't fleeing because you killed its friends, it's fleeing because it's scared

**Cons:**
- Two numbers per cell — doubles the authoring effort
- Matrix becomes harder to read at a glance
- Interaction between axes needs careful rule-writing
- Overkill for most monster behaviors that are either "always attack" or "attack when provoked"

**Best for:** Games where monster psychology matters — survival games, games with domesticatable animals, complex social creatures.

---

## Approach C: Named Standing States + Transition Table

**The idea:** Rather than a continuous score, each pair has a named Standing State. A table of events defines legal transitions between states. Behavior is defined per-state, not derived from a formula.

States:
| State | Display | Default behavior |
|-------|---------|-----------------|
| `PASSIVE` | Green | Ignore player |
| `WARY` | Yellow | Watch player, don't attack |
| `AGGRESSIVE` | Orange | Attack in range |
| `HOSTILE` | Red | Attack on sight |
| `FLEEING` | Gray | Run, don't engage |
| `ENRAGED` | Purple | Attack on sight, ignore flee check |

Transition table (per pair):
```
Event: ATTACKED_BY
  PASSIVE   → WARY
  WARY      → AGGRESSIVE
  AGGRESSIVE → HOSTILE
  HOSTILE   → ENRAGED

Event: KILLED_MEMBER
  PASSIVE   → AGGRESSIVE (skip a step — more severe)
  WARY      → HOSTILE
  AGGRESSIVE → ENRAGED

Event: TIME_PASSED (grudge decay)
  AGGRESSIVE → WARY (after 20 turns)
  HOSTILE   → AGGRESSIVE (after 50 turns)
```

Level check is still a separate runtime layer: even in AGGRESSIVE state, if level gap + cowardice check passes, behavior becomes FLEE.

**UI:** Matrix cells show colored state badges. Click cell → dropdown to set initial state + expandable transition table. Side panel shows a state diagram for the selected pair.

**Pros:**
- Designer intent is explicit — "Rats start PASSIVE, go WARY after one hit" is human-readable
- Transitions are authored, not emergent from math — predictable and debuggable
- State names are meaningful to the design team ("ENRAGED" is clearer than "standing=-95")
- Easy to add lore flavor: a faction called "Feral Dogs" could skip WARY entirely
- Standing decay is expressed as timed transitions, not a numeric decay rate

**Cons:**
- Discrete states can feel snappy — crossing from WARY to AGGRESSIVE is a hard cut
- Transition table grows with number of factions and events
- Can't express partial provocation ("slightly annoyed but not quite WARY")
- The continuous scalar (Approach A) maps naturally to in-game reputation systems if the game has a visible standing number

**Best for:** Games where each monster type has hand-crafted, authored behavior arcs — narrative-heavy RPGs, games with lore-backed faction relationships.

---

## Approach D: Standing Score + Behavior Rule Stack (Hybrid)

**The idea:** Combines the scalar score (Approach A) as the backing store with a small stack of override rules that fire before the threshold check. The rule stack handles exceptional conditions without complicating the baseline model.

Structure per pair:
- `initial_standing`: scalar -100 to +100 (same as Approach A)
- `thresholds`: passive / aggressive / flee (same as Approach A)
- `override_rules`: ordered list of rules that fire first

Example override rules:
```
Rule 1: IF player_level - self_level > 10  →  FLEE  (level gap override)
Rule 2: IF self_hp_pct < 20               →  FLEE
Rule 3: IF enrage_hit_count >= 3          →  AGGRESSIVE  (locked in)
Rule 4: IF self_count / player_count > 3  →  AGGRESSIVE  (boldness)
[fallback: evaluate threshold bands normally]
```

Rules are authored in the tool as condition + outcome pairs from a fixed vocabulary (no code). The rule stack is shared across all pairs in a faction, but individual pairs can add pair-specific overrides.

**UI:** Same matrix + threshold UI as Approach A, plus a "Rules" panel per faction that shows the ordered rule stack. Drag to reorder. A "Simulate" button lets you set HP%, level gap, counts and watch which rule fires with a highlighted trace.

**Pros:**
- Clean separation: baseline standing for common cases, rules for edge cases
- Rules are readable ("IF level gap > 10 → FLEE" is clear)
- Simulate panel eliminates guesswork — designers can verify behavior before exporting
- Doesn't require understanding utility math (Approach D original) or managing state transitions (Approach C)
- Extends Approach A without replacing it — the threshold bands still handle 80% of cases

**Cons:**
- Two systems to understand: scores + rules
- Rule ordering matters and can be subtle — wrong order silently overrides intended behavior
- More authoring surface than pure Approach A
- Game code must implement rule evaluation, not just a threshold lookup

**Best for:** This project, as complexity grows. Start with Approach A; graduate to this when level-aware flee and enrage need to be more nuanced.

---

## Refined Recommendation

### Phase 1 — Build with Approach A

The scalar matrix with per-faction behavior profiles is the right first version:

- **Matrix** shows `initial_standing` per pair, color-coded by threshold band
- **Faction profile** panel has: `always_aggressive` toggle, `cowardice` slider, `level_flee_multiplier`, `enrage_hits`, `grudge_decay_turns`, `standing_change_on_hit`, `standing_change_on_kill`
- **Cell editor** has: standing slider, `passive_threshold`, `aggressive_threshold`, `flee_threshold`, `attack_on_sight` override, notes
- **Class offsets** table: class × faction personal standing delta (optional, additive)

This covers the rat example, always-aggressive undead, and level-aware flee with no rule complexity.

### Phase 2 — Upgrade to Approach D when needed

When level gaps, enrage, and numbers boldness need finer control, add the override rule stack on top of the existing scalar model. The JSON schema expands — existing data stays valid.

---

## Proposed JSON Export Schema

```json
{
  "schema_version": "1.1",
  "factions": [
    {
      "id": "rat_faction",
      "name": "Rats",
      "color": "#8B7355",
      "always_aggressive": false,
      "base_aggression": 30,
      "cowardice": 80,
      "level_flee_multiplier": 2.0,
      "numbers_boldness_ratio": 3.0,
      "aggression_bonus": 20,
      "enrage_hits": 5,
      "grudge_decay_turns": 30,
      "standing_change_on_hit": -15,
      "standing_change_on_kill": -40
    },
    {
      "id": "undead",
      "name": "Undead",
      "color": "#4B0082",
      "always_aggressive": true,
      "cowardice": 0,
      "level_flee_multiplier": 0.0,
      "enrage_hits": 0,
      "grudge_decay_turns": 0,
      "standing_change_on_hit": 0,
      "standing_change_on_kill": 0
    }
  ],
  "relationships": [
    {
      "faction_a": "player",
      "faction_b": "rat_faction",
      "initial_standing": 0,
      "passive_threshold": -10,
      "aggressive_threshold": -30,
      "flee_threshold": -70,
      "attack_on_sight": false,
      "notes": "Rats are neutral until provoked. 2 hits = wary, 3-4 hits = aggressive."
    },
    {
      "faction_a": "player",
      "faction_b": "wolves",
      "initial_standing": -20,
      "passive_threshold": -10,
      "aggressive_threshold": -30,
      "flee_threshold": -80,
      "attack_on_sight": false,
      "notes": "Wolves start wary. Enter the forest and they become a problem."
    }
  ],
  "class_standing_offsets": [
    {
      "class_id": "ranger",
      "faction_id": "rat_faction",
      "offset": 25
    },
    {
      "class_id": "necromancer",
      "faction_id": "undead",
      "offset": 0
    }
  ]
}
```

---

## Behavior Resolution — How the Game Uses This Data

At runtime, for each monster about to take a turn:

```
1. If faction.always_aggressive → behavior = AGGRESSIVE, done.

2. Look up relationship[player_faction][monster_faction].
   live_standing = initial_standing + all standing_change events accumulated this session

3. Apply attack_on_sight: if true and monster has LOS → behavior = AGGRESSIVE, done.

4. Resolve threshold band:
   if live_standing > passive_threshold    → band = PASSIVE
   if live_standing > aggressive_threshold → band = WARY
   if live_standing > flee_threshold       → band = AGGRESSIVE
   else                                    → band = FLEE

5. Level flee check (overrides AGGRESSIVE → FLEE):
   level_pressure = (player_level - monster_level) * faction.level_flee_multiplier
   if level_pressure > faction.cowardice AND band == AGGRESSIVE → band = FLEE

6. Numbers boldness check (overrides FLEE or PASSIVE → AGGRESSIVE):
   if self_count / player_count > faction.numbers_boldness_ratio:
     effective_standing += faction.aggression_bonus
     re-evaluate thresholds

7. Enrage check (overrides everything → AGGRESSIVE):
   if hits_received_this_combat >= faction.enrage_hits → band = AGGRESSIVE (locked)

8. Final behavior = band.
```

---

## UI Layout Sketch

```
┌──────────────────────────────────────────────────────────────────────┐
│  Affinatrix v1              [+ Add Faction]  [Import]  [Export JSON] │
├─────────────────┬────────────────────────────────────────────────────┤
│  Factions       │                 Standing Matrix                    │
│  ────────────── │  (initial standing — color = behavior band)        │
│  > Rats         │                                                    │
│    Wolves       │          Player   Rats  Wolves  Undead  Guards     │
│    Undead  [!]  │  Player    —       0     -20    [AGRO]   +80       │
│    Town Guard   │  Rats      0       —     -30     n/a     -10       │
│    Player       │  Wolves   -20      —      —      n/a     -30       │
│                 │  Undead  [always aggressive — standing N/A]        │
│  [Edit Faction] │  Guards   +80      0     -10    -100      —        │
│  [+ Add]        │                                                    │
│                 │  Legend: [GREEN=Passive] [YELLOW=Wary]             │
│                 │          [ORANGE=Aggro] [RED=Flee] [GRAY=AlwaysHo] │
├─────────────────┴────────────────────────────────────────────────────┤
│  Player → Rats  |  Initial Standing: 0  |  Current Band: PASSIVE     │
│                                                                       │
│  Standing: [-100 ─────────●────────── +100]  value: 0               │
│  Thresholds:  Passive above [-10▲]  Aggressive below [-30▼]          │
│               Flee below [-70▼]     Attack on sight: [OFF]           │
│  Notes: [Rats are neutral. 2 hits = wary, 3–4 hits = aggressive.]    │
└───────────────────────────────────────────────────────────────────────┘
```

**Faction Profile panel (right side or modal):**
```
  Faction: Rats
  ─────────────────────────────
  Always Aggressive: [ OFF ]
  Cowardice:          [████░░] 80
  Level Flee Mult:    2.0
  Enrage After Hits:  5
  Grudge Decay:       30 turns
  ─────────────────────────────
  Standing Events:
    On Hit:    -15
    On Kill:   -40
  Numbers Boldness:
    Ratio:     3.0×
    Bonus:    +20
```

---

## Tech Stack Options

| Option | Pros | Cons |
|--------|------|------|
| **Web app (React + Vite)** | No install, shareable, rich table/slider libs, easy iteration | Needs Electron/Tauri wrapper for local file save |
| **Tauri + React** | Native file dialogs, single `.exe`, Rust backend | More complex build; overkill for v1 |
| **Electron + React** | Desktop + local files, familiar ecosystem | Heavy; slower startup |
| **Rust + egui** | Single binary, consistent with TerminalFantasy | Less mature table/matrix UI; slower iteration on layout |
| **Python + PySide6** | Fast to prototype, good table widgets | Less polished; not easily distributable |

**Recommendation for this project:** Start as a **plain web app (React + Vite)**. It runs instantly, the matrix UI is easy to build with standard components, and JSON export is a native browser download. When you're happy with the data model, wrap it in Tauri for a proper `.exe` with file open/save dialogs. This keeps iteration fast and avoids Rust compile times on the UI layer.
