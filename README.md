# Noodlerator

A math rock riff generator. Pick a style and it writes an original two-guitar riff, plays it and gives you the tab.

Styles run from neo-soul, lo-fi and clean math rock to melodic post-hardcore, built on 9th-chord voicings. Standard tuning, 4/4.
A static web app (no server) with a tab player, and the same engine on the command line.

```bash
bun install
bun dev                                    # the web app
bun run build                              # static site in build/, for any static host
BASE_PATH=/noodlerator bun run build       # the same, for a subfolder of another site
bun run check                              # types
bun test
```

```bash
bun riff                                   # one random 16-bar riff in out/
bun riff --style neo-soul --key "F# minor" --mood nocturnal --complexity 4 --count 5
bun riff --seed 42 --midi --tab            # also write MIDI and print the tab
bun demos                                  # rebuild demos/
```

| Option | Values |
| --- | --- |
| `--style` | `chord-melody`, `interlock`, `cascade`, `neo-soul`, `lofi` (swung), `post-hardcore` (overdriven) |
| `--mood` | `dreamy`, `warm`, `melancholic`, `bright`, `nocturnal`, `restless` |
| `--key` | e.g. `"E major"`, `"C# minor"` |
| `--complexity` | 1 to 5 |
| `--bars` | 4, 8 or 16 (16 = an A and a B section) |
| `--tempo`, `--seed`, `--count`, `--out` | |
| `--loop` | leave out the final ringing chord |

The same options and seed always recreate the same riff, until the engine itself changes.
**Shared links rely on this:** a link holds the settings, the seed and each rewrite, not the notes, so an engine
change makes old links open a different riff. `tests/engine.test.ts` fails when that happens to the first eight demos.

## How it works

1. `harmony.ts` picks a four-bar chord loop for the mood and adds passing chords at phrase ends.
2. `voicings.ts` searches the fretboard for playable grips and chains them so the hand moves little and the top note sings.
3. `patterns.ts` holds the picking patterns, written as gestures ("bass, up the chord, pull down") rather than notes.
   **This is the file to edit to change the style.** Its header explains the notation.
4. `realize.ts` turns gestures into frets within reach of the current grip.
5. `lead.ts` writes the second guitar's leads and harmonies.
6. `critic.ts` scores 24 takes on playability, clashes and melodic variety; the best one wins.

`rerollBars` in `index.ts` rewrites chosen bars over the same chords.

| Where | What |
| --- | --- |
| `src/lib/engine` | The engine. No dependencies. |
| `src/lib/export` | Riff to alphaTex, then `.gp` or `.mid` through alphaTab |
| `src/lib/player.svelte.ts` | Drawing and playback through alphaTab |
| `src/lib/link.ts` | Share links |
| `src/lib/labels.ts` | App name, style names, descriptions and colours |
| `src/lib/prefs.svelte.ts` | What's shown or hidden, remembered in the browser |
| `src/routes/+page.svelte` | The page |
| `patches/` | Fix for an alphaTab 1.8.1 bug that drew chord names over palm-mute marks; `bun install` applies it |

## License

[MIT](LICENSE). It builds on [alphaTab](https://alphatab.net) (MPL-2.0; our one-line change to it is in `patches/`)
and the [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) typeface (OFL-1.1). The guitar sounds come from the
Sonivox soundfont that ships with alphaTab.
