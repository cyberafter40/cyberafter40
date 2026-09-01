# UNKNOWN

A door. Above it, scratched into the plaster: `001`.

Nothing is explained. There is no tutorial, no objective, no hint button and no
text of any kind. Twenty-one still, quiet environments — a room, a stand of
trees, a shore at low tide, a corridor of dead monitors. You click things.
Things change. Sometimes a way out opens.

```bash
npm run build:unknown        # → unknown/dist/unknown.html
```

Open that file. One file, no assets, no server, no network: it works offline
and it will still work offline in ten years.

---

## For everyone else

Everything past this line is behind the game. It will take something away from
you that cannot be given back.

The design, the self-critique that broke it, and the revision that fixed it are
in [`docs/UNKNOWN_DESIGN.md`](../docs/UNKNOWN_DESIGN.md).

<details>
<summary>How the code is arranged</summary>

```
engine/     pure TypeScript. no DOM, deterministic, exhaustively testable
content/    21 environments, as JSON. no code, and no solutions in code
web/        knows how to draw a door. does not know what opening one means
```

Two properties are enforced rather than intended:

**The renderer cannot spoil the game.** It receives a scene, a state and a
boolean. It has no access to the target word except as the same glyph geometry
the player is looking at, and `probe()` exists so it can dim a region that
would refuse without ever being told which verb that region would have emitted.

**Every environment is proved fair on every push.** `engine/solve.ts` is an
exhaustive search over environment states. The test suite runs it over all
twenty-one environments in isolation, and then again as one continuous
playthrough carrying a single memory forward — so *this puzzle has no solution*
and *this puzzle needs something the player had no way to be carrying* are both
build failures rather than things a person discovers at two in the morning.

Adding an environment means adding a JSON file. The engine has no
per-environment branches and the renderer has none either.

</details>

<details>
<summary>Playtesting</summary>

```
unknown.html?trace=1            record everything, with timings
unknown.html?trace=1&env=14     jump to an environment (trace mode only)
```

`window.unknown.summary()` returns a per-environment table. The column that
matters is **how many actions passed before the tester's first action was the
right first action**. High, with few attempts, means opaque — they never got
started. Low, with many attempts, means they understood the opening and the
environment fought them anyway, which is difficult but fair. From the outside
those two look identical and they need opposite fixes.

`window.unknown.forget()` wipes the save, for a fresh blind tester.

```bash
npm run smoke:unknown                        # every environment renders
node unknown/smoke.mjs --shots /tmp/shots    # ...and save a picture of each
```

Look at the pictures. The failure this game is most prone to is a scene that
renders without error and is unreadable, and no assertion catches that.

</details>
