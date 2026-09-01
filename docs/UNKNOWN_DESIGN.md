# UNKNOWN — Game Design Document

> A game that looks like nothing and is secretly a language.

This document is the design. It was written before the code, and the code
implements it. Sections 1–14 are the design as specified. Section 15 is the
self-critique. Section 16 is the revision the critique forced. The code
matches Section 16, not Section 14.

---

## 1. GAME DESIGN DOCUMENT

### 1.1 The pitch

You appear in a bare room. There is a door. Above it, scratched into the
plaster: `001`. You open the door. You appear somewhere else.

That is the whole first minute, and it is deliberately not interesting.

Nothing is ever explained. There is no tutorial, no objective text, no
inventory panel, no hint button. Environments are still, quiet, monochrome
tableaux — a room, a stand of trees, a shore at low tide, a corridor of dead
monitors. You click things. Things change. Sometimes a way out opens.

What the player will eventually work out is that **every action they take is a
word**, that the number over the door is **the sentence they are being asked to
say**, and that they have been reading it as a level number the entire time.

### 1.2 Design pillars

1. **The player must learn how the game works by playing it.** No text teaches
   anything. Ever.
2. **Every rule is inferable from evidence already shown.** The game is hard
   because it is deep, never because it is arbitrary.
3. **The system is small.** Ten verbs, one cancellation law, one reading rule.
   Everything else is consequence. A small system that generates surprise beats
   a large system that generates confusion.
4. **Failure is a sentence you already said.** Resets are cheap and leave a
   visible record.
5. **The first environment must be re-readable.** At the end, the player should
   want to go back to `001` — and find it was already speaking.

### 1.3 The player's emotional arc

| Environments | The player believes | The player says |
| --- | --- | --- |
| 001–005 | "This is a simple point-and-click." | "…is that it?" |
| 006–009 | "The level numbers mean something." | "Wait — what?" |
| 010–013 | "The numbers are objects." *(wrong)* | "I think I figured something out." |
| 013 | The numbers are **actions**. | "NO WAY." |
| 014–018 | "The game remembers me." | "I need to write this down." |
| 019–020 | "It was never a level number." | "I need to ask Reddit about this." |

### 1.4 What the game is not

Not an escape room: there are no keys, codes, locks, or hidden objects behind
paintings. Not an adventure game: there is no story text, no character, no
dialogue. Not a cipher hunt: nothing is encrypted, and no external website is
ever needed. The game is fully playable and fully solvable offline, alone.

---

## 2. CORE PUZZLE LANGUAGE

### 2.1 The one-paragraph version

There are ten verbs, numbered 0–9. Every interaction in the game emits exactly
one verb. The verbs the player emits, in order, form an **utterance**. Verb 0
is silence and vanishes. Any two adjacent verbs that sum to 10 are opposites
and annihilate each other. What remains is the player's **reduced utterance**.
Every environment displays a number. That number, reduced by the same rules, is
the utterance the way out is waiting to hear.

### 2.2 The alphabet is the number system

The critical, deliberately-hidden identity:

> **The digits on the plaque and the glyphs in the world are the same ten
> characters.**

The player is shown digits (`238`) on plaques because digits read as a level
number. They are shown glyphs (`□ ▲ ▼`) in the world because glyphs read as
decoration. They are the same alphabet in two typefaces. Realising this is
AHA #5 and the game's hinge.

### 2.3 The cancellation law

```
inverse(n) = 10 − n        for n in 1..9
inverse(0) = 0             (0 is identity, not an involution)
inverse(5) = 5             (5 is its own opposite)
```

Reduction: drop every 0; repeatedly delete adjacent pairs summing to 10.

```
1 9            → (empty)     open then close: you said nothing
4 1 9 6        → (empty)     nested; approach, open, close, withdraw
5 5            → (empty)     look twice and you never looked
2 0 0 8        → (empty)     waiting does not separate opposites
1 1 7          → 1 1 7       repetition is NOT cancellation
2 3 8          → 2 3 8       3 sits between 2 and 8 and keeps them apart
```

This is free-group reduction: the free product of four free generators
`{1,2,3,4}` with one involution `{5}`. It is confluent — the reduced form is
unique regardless of the order deletions are applied — which is why the engine
can validate puzzles by exact string comparison and why the player can trust
their own bookkeeping.

The player never sees this stated. They see two glyphs appear in the trace
strip and then quietly dissolve into each other, and they think *huh*.

---

## 3. SYMBOL SYSTEM

### 3.1 The ten glyphs

Glyphs are constructed, not drawn. Each is a set of polylines in a unit square.

| n | glyph | shape |
| --- | --- | --- |
| 0 | `·` | a single centred dot |
| 1 | `Γ` | tall left bar with an arm reaching up-right |
| 2 | `▲` | triangle, apex up |
| 3 | `≡`↘ | three horizontal strokes, left-aligned, shortening downward |
| 4 | `→` | arrow pointing right |
| 5 | `⊙` | a ring around a dot |
| 6 | `←` | arrow pointing left |
| 7 | `≡`↗ | three horizontal strokes, right-aligned, shortening upward |
| 8 | `▼` | triangle, apex down |
| 9 | `⌐`↙ | tall right bar with an arm reaching down-left |

### 3.2 The rotation law (hidden layer)

> **A glyph rotated 180° is its opposite.**

```
rot180(1) = 9      rot180(2) = 8      rot180(3) = 7      rot180(4) = 6
rot180(5) = 5      rot180(0) = 0
```

This is not a mnemonic bolted on afterwards. In the source, glyphs 6–9 are
*computed* by rotating glyphs 4–1; 0 and 5 are the only shapes with 180°
rotational symmetry, and they are exactly the two self-inverse verbs. The
visual law and the algebraic law are one law.

Consequences the player can discover and use:

- Two glyphs seen in different environments are recognisably "the same one
  upside down" — the single most screenshot-shareable fact in the game.
- A **word** rotated 180° reverses its order *and* inverts each glyph, which is
  precisely the inverse of the word: `rot180(word) = word⁻¹`. So a reflection
  in still water does not show you the sentence. It shows you how to take it
  back. Environment 011 is built on this.

### 3.3 Where glyphs appear

Never in a UI panel. Only:

- scratched into world surfaces (doors, stones, gravestones, monitor glass)
- in the **trace strip**: a faint row along the bottom edge that accumulates
  the player's utterance and visibly cancels
- as the exit inscription in the final environment

The trace strip is absent in environments 001–004, fades in for one beat in
005, and is permanent thereafter. Nothing announces it.

---

## 4. NUMBER SYSTEM

### 4.1 The verbs

| n | verb | how the world affords it |
| --- | --- | --- |
| 0 | **WAIT** | click empty ground or sky |
| 1 | **OPEN** | door, window, gate, shell, hatch, box — closed → open |
| 2 | **TAKE** | pencil, branch, stone, shell — on ground → in hand |
| 3 | **MARK** | inscribe a surface (needs a marking tool in hand) |
| 4 | **APPROACH** | step toward a thing — far → near |
| 5 | **LOOK** | attend to a thing (self-inverse) |
| 6 | **WITHDRAW** | step away — near → far |
| 7 | **ERASE** | efface a mark, break a pane, snap a branch, kill a light |
| 8 | **PLACE** | set down, lower, plant, seat — in hand → on ground |
| 9 | **CLOSE** | open → closed |

### 4.2 Six channels, ten verbs

Every interactable region on every prop belongs to exactly one of six channels.
Five channels are *toggles between opposites*; one is self-inverse; one is
ambient. That is the entire input system.

| channel | emits | condition |
| --- | --- | --- |
| `aperture` | 1 / 9 | toggles closed ↔ open |
| `carry` | 2 / 8 | toggles grounded ↔ held (hand holds one thing) |
| `proximity` | 4 / 6 | toggles far ↔ near (being near one thing is being far from the rest) |
| `surface` | 3 / 7 | toggles unmarked ↔ marked (marking requires a tool) |
| `gaze` | 5 | always 5 |
| ambient | 0 | click nothing |

The rotation law, the cancellation law and the input system are three
descriptions of one structure. A player who notices *"everything I can do, I
can undo, and undoing wipes both from the record"* has the game.

### 4.3 Verb 0 is the load-bearing exception

Waiting emits nothing linguistically but advances the world one beat: tides
rise, the sun moves, birds settle, lights cycle. So **time is free**. The
utterance and the world are two channels, and 0 touches only one of them. This
split is what makes the beach and pier environments possible and what makes
Environment 001's plaque `001` honest: `0 0 1` reduces to `1`, and a confused
player standing around before opening a door has performed it exactly.

---

## 5. OBJECT SEMANTICS

Objects are not symbols. **Affordances are symbols.** An object is a bundle of
channels, and two objects that share a channel emit the same glyph.

```
door     aperture(1/9)  proximity(4/6)  gaze(5)  surface(3/7)
window   aperture(1/9)  proximity(4/6)  gaze(5)  destructible → 7
shell    aperture(1/9)  carry(2/8)      gaze(5)
pencil   carry(2/8)     gaze(5)                  tool: mark
branch   carry(2/8)     gaze(5)                  tool: mark
chair    carry(2/8)     proximity(4/6)  gaze(5)
table    surface(3/7)   proximity(4/6)  gaze(5)
stone    carry(2/8)     surface(3/7)    gaze(5)
tree     proximity(4/6) gaze(5)         surface(3/7)
switch   aperture(1/9)  gaze(5)
lamp     aperture(1/9)  gaze(5)         destructible → 7
water    gaze(5)        proximity(4/6)
```

The pivotal evidence, planted early and repeated: opening a **window** in
Environment 002 satisfies a door that wanted `1`. Opening a **shell** in 009
emits the same glyph as opening a **door** in 001. The glyph never belonged to
the door.

**Objects the player carries out of an environment come with them.** A pencil
taken in 003 is lying on a stone in a forest in 008. This is the first "wait…
what?", and later it is a hard dependency.

---

## 6. COMBINATION RULES

Combination is concatenation plus reduction. That is deliberately *not* simple
arithmetic, and it produces all four behaviours the brief asks for:

| pattern | result | why |
| --- | --- | --- |
| `A + B = C` | `2 3` is a new, longer word | generic case |
| `A + B` = sequence | order matters: `2 3` ≠ `3 2` | non-commutative |
| `A + B` = "repeat" | `1 1` stays `1 1` | repetition is not cancellation |
| `A + B` = "reverse" | `rot180(w) = w⁻¹` | the reflection law |
| `A + B` = meaningless | `1 9` = silence | annihilation |

Context that changes what a combination *means in practice* (rather than
changing the algebra, which never changes):

- **order** — `2 3 8` opens a door that `8 3 2` does not
- **state** — marking a marked stone emits 7, not 3
- **position** — approaching B while near A emits `6 4`, not `4`
- **tool possession** — no pencil, no `3`
- **irreversibility** — a broken pane cannot be un-broken; that `7` is permanent
- **time** — a shell underwater affords nothing until the tide falls

---

## 7. ENVIRONMENT TYPES

Five families, each teaching one thing, then recombined.

| family | environments | teaches |
| --- | --- | --- |
| **A — ROOM** | 001, 002, 003, 004, 005 | that acting changes things; object identity |
| **B — FOREST** | 006, 007, 008 | position and orientation; annihilation |
| **C — WATER** | 009, 010, 011 | time, state, and reflection |
| **D — FACILITY** | 012, 013, 014 | sequence, repetition, irreversibility |
| **E — SURREAL** | 015, 016, 017, 018, 019, 020 | cross-environment memory; the reveal |

Surrealism is rationed. Nothing violates physics before Environment 015, with
one exception: an object the player carried follows them, from 008 onward. That
single anomaly is the crack that everything later comes through.

---

## 8. THE TWENTY-ONE ENVIRONMENTS

Plaque numbers are non-sequential on purpose: they must read as arbitrary IDs.
`target` is what the way out is listening for; it is the same as the plaque
everywhere except the four environments where being wrong about that is the
puzzle.

| # | plaque | target | reduced | what it is for |
| --- | --- | --- | --- | --- |
| 001 ROOM | `001` | `001` | `1` | a door. open it. almost nothing happens |
| 002 ROOM | `019` | `019` | *empty* | the door has no handle; the window does. open it and close it again |
| 003 ROOM | `238` | `238` | `238` | pencil, table, door. ordinary adventure-game business — and the plaque said 238 |
| 004 ROOM | `04` | `04` | `4` | four objects, plaque `04`. **Theory A fully armed** |
| 005 ROOM | `015` | `015` | `15` | open the window and look through it. **the trace appears** |
| 006 FOREST | `046` | `046` | *empty* | walk to a tree and walk back. **Theory A dies.** the seven trees trace an arrow |
| 007 FOREST | `023` | `023` | `23` | take the branch, scratch the stone. **Theory B armed** |
| 008 FOREST | `253` | `253` | `253` | the stone is already scratched, and a pencil from 003 is lying in a forest |
| 009 SHORE | `314` | `314` | `314` | 3 rocks, 1 boat, 4 shells, and none of that is what 314 means. wait for the tide |
| 010 PIER | `505` | `505` | *empty* | look twice at one thing, under a beat budget |
| 011 MIRROR | `2` | `2` | `2` | one stone, one glyph, one mirror. **the rotation law, in isolation** |
| 012 LAKE | `968` | `241` | `241` | nothing here can say 9 first. the water shows the plaque upside down |
| 013 FACILITY | `117` | `117` | `117` | two things opened, one thing broken. **repetition is not cancellation** |
| 014 FACILITY | `145` | `145` | `145` | **one prop, three digits. Theory B dies. the central AHA** |
| 015 FACILITY | `027` | `027` | `27` | breaking is permanent, and the attempt ends the moment it is wasted |
| 016 CLEARING | `053` | `053` | `53` | **meta:** nothing here can be picked up. bring something |
| 017 CEMETERY | `3?7` | `357` | `357` | **meta:** five graves, four legible, dates that sum to ten |
| 018 ROOM | `238` | `278` | `278` | **meta:** 003 again, still numbered 238, and the old door refuses. unsay it |
| 019 CORRIDOR | `4796` | `4136` | `4136` | the number will not hold still. its shadow will, upside down |
| 020 WATCHTOWER | `5` | `5` | `5` | approaching says 4 and leaving says 6, and neither cancels a 5. **do not go** |
| 021 ROOM | *your own* | `@transcript` | — | 001's room, no number, and an inscription in glyphs |

### Requirement coverage

3+ indoor (001–005) · 3 forest (006–008) · 3 water (009–011) · 3 facility
(013–015) · 3+ abstract (018, 019, 021) · 3 meta-puzzles (016, 017, 018) ·
cross-environment (016, 018, 021) · major AHA (014) · early false theory
(A dies at 006, B dies at 014) · late reveal (021).

Two environments are worth calling out as the load-bearing ones. **014** is
where the game stops being a point-and-click: one hatch, and a three-digit
number that cannot possibly be naming objects. And **012** is where the
alphabet stops being decoration: the number over the gate reads `968`, and its
reflection in the water reads `241`, which is the answer, because a word turned
upside down is the word that undoes it.

## 9. PLAYER KNOWLEDGE PROGRESSION

The engine records what the player has been *shown*, never what they have
*understood*. Nothing is ever unlocked by the game deciding the player "gets
it". This list is the design's honesty check: every rule has an environment
that proves it before an environment that requires it.

| # | realisation | first evidence | first required |
| --- | --- | --- | --- |
| 1 | acting changes the world | 001 | 001 |
| 2 | the door is not special; the *act* is | 002 | 002 |
| 3 | actions leave glyphs | 005 | — |
| 4 | glyphs cancel in pairs | 005 | 006 |
| 5 | the plaque is not a count | 006 | 009 |
| 6 | carried objects persist | 008 | 016 |
| 7 | waiting changes the world, not the sentence | 009 | 009 |
| 8 | a glyph upside down is its opposite | 011 | 012 |
| 9 | repetition is not cancellation | 013 | 013 |
| 10 | **the plaque is a sequence of actions** | 003 (retroactively) | 014 |
| 11 | breaking a thing can end the attempt | 015 | 015 |
| 12 | environments remember their own past | 008 | 018 |
| 13 | you can decline to travel | 006 | 020 |
| 14 | you have been speaking since 001 | 021 | 021 |

Row 10 is the point of the whole document: the first evidence for the central
mechanic is Environment 003 — the third thing the player ever sees, where they
pick up a pencil, draw on a table, put the pencil down, and walk out of a room
numbered 238 — and it is not *required* until Environment 014. Eleven
environments of runway between the clue and the exam.

---

## 10. META-PUZZLE STRUCTURE

A meta-puzzle is one that cannot be solved from what is visible.

- **016 CLEARING** requires an object carried from an earlier environment. The environment is
  otherwise complete and consistent; the player must realise the deficiency is
  in their own history. Unlabelled environment re-entry exists (see §12) so
  this is a detour, never a dead end.
- **017 CEMETERY** requires reading five gravestones as a statement about the
  cancellation law rather than as dates.
- **018 ROOM** requires the mark the player themselves left in 003, the rotation
  law from 011 and 012, and the willingness to invert a word.
- **019 CORRIDOR** requires the rotation law applied to a whole word rather than
  a single glyph.
- **021 ROOM** requires the player's own recent transcript. It is different for
  everyone and correct for everyone.

That is 5 of 21 (24%) unsolvable from the current environment alone, satisfying
the 20% floor.

---

## 11. FINAL REVEAL CONCEPTS

Three layers, resolving in order.

**Layer 1 — the plaque was never a level number.** It was the sentence you were
asked to speak. The exit was not a goal; it was a listener.

**Layer 2 — the alphabet was never hidden.** Digits and glyphs are the same ten
characters. The game showed the player the answer in a legible typeface every
single time and relied on the convention that numbers over doors are labels.

**Layer 3 — the language was never the world's.** Environment 021 is the room
from 001, and the number over the door is gone. In its place, in the alphabet
the player has spent the whole game learning to read, is the tail of their own
recent speech — their sentence, unique to them — and it must be spoken back.
Every other plaque in the game was written in digits so it could be mistaken
for a label. This one is written in glyphs because there is no longer any point
pretending. The player did not learn the world's language. The world learned
theirs.

And the tail: `001` reduces to `1`. OPEN. In the first environment, before the
player knew there was a question, they were asked one and answered it
correctly. The scratch beside the door was glyph 1 the whole time.

The intended final act is the player closing the game and reopening
Environment 001.

---

## 12. TECHNICAL ARCHITECTURE

Strict separation, enforced by the module graph:

```
content/*.json      data. no code, no solutions expressed as code.
engine/             pure TypeScript. no DOM. deterministic. testable.
  verbs.ts          the ten verbs, channels, inverse law
  glyphs.ts         glyph geometry; 6..9 computed as rot180 of 4..1
  word.ts           reduce, equal, invert
  schema.ts         types + a validator for content
  engine.ts         PuzzleEngine — the only thing that knows what solving is
  memory.ts         cross-environment world memory, transcript, failures
web/                renderer + input. knows how to draw a door.
                    DOES NOT KNOW what opening one means.
```

**The renderer must not be able to spoil the game.** It receives an environment
and a state snapshot and draws them. It never receives the target word except as
opaque glyph geometry for the plaque, and it has no access to
`PuzzleEngine.isSolved` reasoning — only to the boolean the engine emits after
an action. This is a hard architectural rule, and there is a test for it.

```
PuzzleEngine
  start(env, memory)          → State
  act(state, propId, channel) → { state, emitted, solved, failed, reason }
  wait(state)                 → advances a beat, emits 0
  reduced(state)              → the reduced utterance
  isSolved(state)             → reduced(state) === reduce(env.target)
  recordFailure(memory, env)  → ghost utterance + tally
```

Content authoring adds a JSON file and nothing else. The engine has no
per-environment branches.

---

## 13. DATA SCHEMAS

The shipped schema, verbatim from `unknown/engine/schema.ts`. A real
environment file (`unknown/content/environments/009.json`, the shore):

```jsonc
{
  "id": "009",
  "plaque": "314",          // what the player reads. never parsed for truth
  "target": "314",          // what the way out is listening for, before reduction
  "plaqueAs": "digits",     // "glyphs" in exactly one environment, and for a reason
  "family": "WATER",
  "title": "SHORE",
  "beatLimit": 22,          // refusals and waits both cost one
  "cycle": 3,               // beats per world phase — this is what a tide is
  "startsHolding": "driftwood",
  "trace": true,            // is the utterance visible on the ground here
  "props": [
    {
      "id": "shell-a",
      "archetype": "shell",         // must be one the renderer can draw
      "at": [0.09, 0.78],
      "channels": ["aperture", "gaze"],
      "phases": [1]                 // only here at low tide
    },
    {
      "id": "rock-b",
      "archetype": "rock",
      "at": [0.27, 0.73],
      "channels": ["surface", "gaze"],
      "memoryKey": "stone-forest",  // scratched here, still scratched elsewhere
      "tool": false,
      "destructible": false
    },
    { "id": "path", "archetype": "path", "at": [0.965, 0.46],
      "channels": [], "role": "exit" }
  ],
  "accepts": ["branch", "pencil"],  // what a carried item may become here
  "acceptAt": [0.14, 0.78],
  "ghostSurface": "rock-b"          // where abandoned sentences stay scratched
}
```

```ts
type Channel = 'aperture' | 'carry' | 'proximity' | 'surface' | 'gaze';
type Verb = 0|1|2|3|4|5|6|7|8|9;

interface PropState {
  open: boolean; held: boolean; near: boolean;
  marked: boolean; broken: boolean; gone: boolean;
}

interface EnvState {
  props: Record<string, PropState>;
  word: Verb[];        // the utterance, always already reduced
  spoken: Verb[];      // everything said here, unreduced, for the transcript
  voiced: number;      // the way out will not open before you speak once
  beats: number; beatLimit: number; worldTime: number;
  held: string | null;
  target: Verb[];
  solved: boolean;
  failed: 'time' | 'unspeakable' | null;
  ghosts: Verb[][];
}

interface WorldMemory {
  held: string | null;                    // archetype, so a pencil stays a pencil
  marks: Record<string, boolean>;         // by memoryKey
  ghosts: Record<string, Verb[][]>;       // by environment id
  failures: Record<string, number>;
  totalFailures: number;
  cleared: string[];
  transcript: { env: string; verbs: Verb[] }[];
  notebook: string;
}
```

The engine's whole surface:

```ts
start(env, memory)              → EnvState
probe(env, state, prop, chan)   → { verb } | { refusal }     // what would happen
act(env, state, prop, chan)     → { state, emitted, refusal, justSolved, justFailed }
wait(env, state)                → the same, for verb 0
canLeave(state)                 → boolean
commit(env, state, memory, how) → folds marks and the held item into the world
solve(env, state)               → an exhaustive search, for tests and for fairness
prepare(env, memory)            → the environment this particular player walks into
```

`probe` exists so the renderer can dim a region that would refuse without ever
being told which verb it would have emitted.

---

## 14. MVP DEVELOPMENT PLAN

1. `verbs.ts` + `word.ts` + `glyphs.ts` with tests — the language has to be
   provably correct before anything is drawn.
2. `schema.ts` and a content validator.
3. `engine.ts` with tests for all six channels.
4. Twenty-one environment JSON files.
5. **Solvability harness**: an exhaustive solver run over every environment,
   plus a front-to-back playthrough carrying one memory forward, so that
   cross-environment dependencies are proved rather than hoped for.
6. Renderer, audio, notebook.
7. Blind-playtest instrumentation and a browser smoke test.

---

## 15. SELF-CRITIQUE

Written against the design above, before implementation. Findings are ordered
by severity.

### 15.1 Brute force is trivial in short environments

**Severe.** Environment 001 wants `1`. There is one door and one channel. A
player mashing everything solves it in three clicks — fine, that is intended.
But Environment 013 wants `145` and has one prop with three channels: that is
`3^n` over n clicks with free undo, and a bored player finds it in under a
minute *without understanding anything*. The central AHA can be brute-forced
past. That is the worst possible failure for this design.

### 15.2 Free undo destroys tension everywhere

**Severe, and the cause of 15.1.** Because every channel is a toggle and
toggling back annihilates, the utterance is always resettable to empty at zero
cost. There is no pressure, no commitment, and no reason to think before
clicking. The cancellation law — the most beautiful thing in the design — is
also the thing that makes the game a slot machine.

### 15.3 "Theory B" is not a theory anyone will hold

**Moderate.** The design claims players will believe digits are object indices
and that 013 kills it. But environments 001–012 give almost no support for that
reading; the design only claims 007–014 accidentally support it. A false theory
that nobody adopts does no work. The false-theory structure is currently one
theory (counting), not two.

### 15.4 Environment 006 solves itself

**Moderate.** `046` reduces to empty, and proximity auto-withdraws when the
player approaches something else. So a player who walks to a tree, then walks
to another tree, then leaves has emitted `4 6 4 6` → empty and solved it
without noticing anything happened. The environment intended to teach
annihilation cannot be *observed* teaching it.

### 15.5 The plaque/target duality is unfalsifiable early

**Moderate.** In 001 (`001`→`1`), 002 (`010`→`1`), 004 (`004`→`4`) the plaque
has exactly one non-zero digit and exactly one obvious action. A player cannot
distinguish "the plaque is the action" from "there is one obvious thing to do".
Five environments of no information is too many; the hook in 003 is doing all
the work alone and is easy to miss because the actions there feel motivated.

### 15.6 Environment 016 is unfair as specified

**Severe.** "The missing digit is your failure count mod 10" is not inferable.
Nothing anywhere teaches that gravestone dates track failures, and a player who
happens to have zero failures gets a different puzzle than one who has twelve.
This violates the fairness rule outright. It is a good idea implemented as a
guess.

### 15.7 Environment 011's reflection is a leap

**Moderate.** The player must invent the rule "reading the reflection means
inverting the word" from a single unachievable plaque. `rot180(word) = word⁻¹`
is only derivable if the player already knows individual glyphs invert under
rotation, and the design never shows that in isolation. The proof is missing.

### 15.8 The `surface` channel is asymmetric and will read as a bug

**Minor but corrosive.** Marking requires a tool; erasing does not. A player
holding nothing who clicks a marked stone emits 7, and a player holding nothing
who clicks an unmarked stone gets no response at all. Silent no-ops in a game
with no text read as broken, not as rules.

### 15.9 Environment 020 can be unwinnable

**Severe.** The target is the reduced transcript of the entire run. A long
messy run reduces to a long messy word — plausibly 30+ verbs — that must be
reproduced exactly in one room with a handful of props. That is not a finale,
it is a punishment for exploring, and it may be literally impossible if the
word requires verbs the final room does not afford.

### 15.10 Held-item follow-through is undefined at the seams

**Minor.** If the player carries the pencil into 013 (one hatch, no ground
props), where is it? Content must answer this for every environment or props
will pop into scenes they were not designed for.

### 15.11 Hotspots risk exactly the pixel-hunting the brief forbids

**Moderate.** Six channels on a small prop drawn as line art means small
targets, especially on a phone.

### 15.12 The trace strip explains too much, too permanently

**Minor.** Once permanent, the strip turns the game from "observe the world"
into "read the HUD". It is the only UI element and it becomes the whole game.

### 15.13 Nothing prevents a player from missing the strip entirely

**Moderate.** It appears for one beat in 005. A player who is looking at the
window will not see it, and there is no second chance.

### 15.14 Predictable pattern: the plaque always has three digits

**Minor.** 001, 010, 238, 004, 015, 046, 023, 253, 314, 505, 968, 117, 145,
700, 253 — fifteen consecutive three-digit numbers trains the player to expect
length 3, which is a free constraint I am handing them and a tell that the
numbers are structured rather than arbitrary.

---

## 16. REVISION

Each revision below is implemented in the code.

### R1 — Commitment: acts settle (fixes 15.1, 15.2)

The utterance is not freely rewritable. A verb becomes **settled** once the
player emits a *different* verb after it: only the most recent unsettled verb
can be annihilated by its opposite. Concretely, reduction still happens, but
only at the tail, and only immediately.

```
1 9        → empty        (close undoes the open you just made)
1 5 9      → 1 5 9        (you looked in between; the open is settled)
4 1 9 6    → empty        (nested, still immediate at each step)
```

Formally the tail-only rule and free reduction agree on every word the player
can produce, because the player produces words left to right — this is the same
confluent reduction, evaluated online. Nothing about the mathematics changes.
What changes is what a mistake costs. **An interposed action makes a mistake
outlive the next click**: a stray verb in the middle of an utterance cannot be
picked out, only unwound from the outside in, by saying the inverse of
everything after it in reverse order. That is not impossible. It is exactly as
hard as understanding the inverse law — which is the point. Undoing a mess is a
demonstration that you have the rules, not a way around needing them.

Three things do the rest of the anti-brute-force work, and they are the honest
answer to 15.1:

- **`beatLimit` is mandatory.** Refusals cost a beat and waits cost a beat, so
  flailing runs out of world well before it runs out of combinations.
  Environment 006 allows four beats and its answer takes two. The budget is
  never shown as a number: the light fails, the vignette closes in.
- **Some verbs do not come back.** Breaking a thing is permanent, and the
  engine notices the moment an environment has been broken past saving —
  `stillWinnable` runs an exhaustive search and ends the attempt at once,
  rather than letting somebody spend the rest of their beats on a room that has
  already stopped listening.
- **Refusals are legible.** They knock, the prop recoils, and they say nothing
  at all. So random clicking is loud, slow and visibly getting nowhere, which
  is the feedback a player needs to stop doing it.

### R2 — Two live false theories (fixes 15.3, 15.5)

Theory A (**counting**) is armed as designed and dies at 006.

Theory B is replaced with something players will genuinely hold:
**"the plaque is a clock/ordering of the props"** — i.e. digit *k* means
*interact with the k-th prop, left to right*. To arm it, environments 007, 008,
009 and 012 are laid out so that the k-th prop from the left is exactly the prop
whose required verb is *k*. Four consecutive confirmations is enough for a
theory to feel proven. It dies at 013, which has one prop and three digits.

And to fix 15.5, Environment 002's plaque changes from `010` to `019`:
`1 9` — open the window, then close it again. Reduced: empty. The door opens
when the player *undoes* what they did. This is jarring at Environment 2, is
solvable by accident within seconds (everyone toggles a thing twice), and plants
annihilation three environments before the strip exists to explain it. The
retroactive click when the strip arrives in 005 is much stronger.

### R3 — 006 must be witnessed (fixes 15.4)

Proximity no longer auto-withdraws. Approaching B while near A is simply
refused — the player must step back first. This makes `4 6` deliberate,
visible, and impossible to perform by accident. Environment 006 gains a beat
limit of 4, so wandering cannot stumble into it.

### R4 — The rotation law gets a proof environment (fixes 15.7)

New Environment **011a — MIRROR**, inserted before the lake, replacing the
weakest room. A single mirror, a single stone bearing a single glyph, plaque
`22`. The mirror shows the stone's glyph rotated: the player sees `▲` and `▼`
side by side and must produce `2 2` while the mirror insists on `8`. One glyph,
one rotation, in isolation, with no word-order confound. Only after this does
011 LAKE ask the player to rotate a whole word.

The lake's inscription is also made falsifiable rather than merely
unachievable: attempting `968` produces a distinct, audible refusal (a low
double knock the player has heard nowhere else), so it reads as *wrong* rather
than *broken*.

### R5 — The cemetery becomes fair (fixes 15.6)

The gravestones do not encode failure counts, and nothing in the game does.
There are five graves. Four are legible — `9-1`, `8-2`, `7-3`, `6-4` — and the
fifth reads `5-`. They are not dates. They are the cancellation law, carved
five times, with the last one left as an exercise, and the answer is 5.

The plaque over the gate reads `3?7`, so the sentence is `3 5 7`: mark
something, look at something, rub the mark out. Which is also, quietly, the
proof of R1 — a 3 and a 7 that would have annihilated each other are held apart
by the 5 between them. The environment teaches the thing it is testing.

There is a second gift in it. Reading a gravestone is looking at it, and
looking emits 5, and two 5s cancel. So a player may read the graves for free,
as long as they read an even number of them. Several people will solve this
environment by accident on the way to understanding it and spend an hour
working out why it worked. That is the best kind of confusion this game can
produce.

The personal-answer idea does not survive here — it was unfair and it is gone.
It survives where it is fair: in Environment 021, where the answer really is
different for every player and every player can read it.

### R6 — The finale is bounded (fixes 15.9)

Environment 021's exit is inscribed not with the whole transcript but with the
reduced transcript of the player's **last five environments**, truncated to its
final four verbs. The room affords all ten verbs — door, window, pencil, table,
chair, lamp, and the ground underfoot.

Speakability is not assumed. `prepare()` runs the solver against the candidate
before the player ever sees it and shrinks the tail — four verbs, then three,
then two, then one — until it finds one this room can actually say, falling
back to `1`, which is where the game started. So the finale is winnable for
everyone, including a player who arrived having barely spoken. The reveal is
intact: it is still *your* sentence.

And it is written in glyphs. Every other plaque in the game is digits, because
a number over a door has to be mistakable for a label. This one is not, because
by now it cannot be.

### R7 — `surface` symmetry and silent no-ops (fixes 15.8)

Erasing now also requires a tool in hand ("you cannot rub out a groove with
your thumb"), making the channel symmetric. And **no interaction is ever
silent**: every refused action plays the refusal knock and produces a small
recoil animation on the prop. Refusals cost a beat but emit no verb. The player
can always tell "that did nothing" from "I clicked nothing".

### R8 — Held items are content, not accident (fixes 15.10)

Every environment declares `accepts: string[]` — which carried archetypes may
appear, and at which anchor. An item with nowhere to go waits outside and is
returned on exit. No prop ever appears in a scene that has no place for it.

### R9 — Hotspot floor (fixes 15.11)

Channels are laid out as non-overlapping regions with a minimum 44 px hit box
at the smallest supported viewport, computed by the renderer from the prop's
drawn bounds; props too small to carry all their channels are drawn larger.
Hover reveals a soft outline. No channel is ever hidden behind another.

### R10 — The strip is atmospheric, not a HUD (fixes 15.12, 15.13)

The strip is permanent from 005 onward but rendered as scratches on the
environment's floor/ground plane at the bottom edge — part of the world, at low
contrast, and it dims as the environment ages. Critically, it is **repeatable
evidence rather than a one-time event**: it fades in whenever a verb is
emitted, in every environment from 005 on, so a player who missed it in 005 has
fifteen more chances. Its first appearance in 005 is accompanied by the only
diegetic sound in the game that is used exactly once.

### R11 — Plaque lengths vary (fixes 15.14)

Shipped plaques: `001`, `019`, `238`, `04`, `015`, `046`, `023`, `253`, `314`,
`505`, `2`, `968`, `117`, `145`, `027`, `053`, `3?7`, `238`, `4796`, `5`, and
the last has no number at all. Lengths one to four, one with a hole in it, and
one repeated — because `238` turning up a second time, over a door that will no
longer accept it, is worth more than any new number would have been.

### R12 — A blind-playtest mode ships with the MVP

`?trace=1` records every action, refusal, reset, beat and environment
transition with timings, and `window.unknown.summary()` returns a
per-environment table: attempts, wall time, actions, refusals, distinct verbs
tried, and **how many actions passed before the player's first action was the
right first action**.

That last column is the one that matters. A high number with few attempts means
the environment is opaque — the tester never even got started. A low number
with many attempts means they understood the opening and the environment fought
them anyway, which is difficult-but-fair. Those two look identical from the
outside and need completely opposite fixes, and this is the only instrument
that tells them apart.

`?trace=1` also enables `&env=N` for jumping straight to an environment. It is
gated behind the trace flag on purpose: a player who found that in a URL would
be skipping the only thing the game has to offer.

### R13 — Two rules found during implementation

Neither was in the design; both were forced by the code and are better than
what they replaced.

**The solver's state key has to include whether anything has been said.**
Environments whose target reduces to nothing — open a window and close it
again — pass through a world byte-identical to the one they started in. The
only thing separating *solved* from *not started* is that something was said
and then taken back. Three environments were silently unsolvable until this was
noticed, and the front-to-back playthrough test is what noticed it.

**Environment 015 had a safety net and it had to go.** The lamp was markable,
which quietly made it a second, reversible way to say 7 — so breaking the
monitor at the wrong moment was always recoverable, and the one environment
whose whole job is to teach that some things do not come back taught nothing.
It is a lamp now: something to switch on and off, and no help at all.

---

## 17. WHAT SHIPPED

```
docs/UNKNOWN_DESIGN.md        this document

unknown/
  engine/                     pure TypeScript. no DOM, deterministic, testable
    verbs.ts                  the ten verbs, six channels, the inverse law
    word.ts                   reduce, speak, invert — the whole grammar
    glyphs.ts                 geometry; 6..9 are rot180 of 4..1, not authored
    schema.ts                 types, archetypes, content validator
    memory.ts                 what the world remembers about the player
    engine.ts                 the only module that knows what solving means
    solve.ts                  exhaustive search: fairness, and runtime dead ends
    world.ts                  carried items, and the finale's personal target
  content/environments/*.json 21 environments. no code
  web/                        renderer, layout, audio, notebook, session
  build.mjs                   → unknown/dist/unknown.html, one file, 42 KB
  smoke.mjs                   every environment renders; 001 can be played

__tests__/unknown/            89 tests
  language.test.ts            the algebra and the glyph rotation law
  engine.test.ts              all six channels, refusals, irreversibility
  environments.test.ts        every environment solvable + a full playthrough
```

```bash
npm run build:unknown   # → unknown/dist/unknown.html
npm test                # the language, the engine, all 21 environments
npm run smoke:unknown   # a real browser, every environment drawn
```

Open `unknown/dist/unknown.html`. It is one file with no assets, no network
and no backend: the twenty-one environments, the engine and the entire
soundtrack are in the bundle. Nothing about this game stops working when
something goes offline, which matters for a game whose community is expected to
be trading theories about it years later.

Two things the architecture enforces rather than merely intends. The renderer
cannot spoil the game: it is handed a scene, a state and a boolean, and has no
access to the target word except as the same glyph geometry the player is
looking at. And every environment is proved fair on every push — `solve.ts` is
run over all twenty-one in isolation *and* in one continuous playthrough
carrying a single memory forward, so "this puzzle has no solution" and "this
puzzle needs something the player had no way to be carrying" are build
failures, not player experiences.

---

## 18. WHAT THE PLAYER SHOULD BE ABLE TO SAY AT THE END

> "It told me in the first room. It wrote it over the door. I read it as a
> level number for six hours."
