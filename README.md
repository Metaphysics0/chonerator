# Chonerator

A tribute to CHON. Pick a song, set how hard it should be, and it writes a new two-guitar riff with that song's feel,
plays it and gives you the tab.

**[Try it at ryanroberts.dev/chonerator](https://www.ryanroberts.dev/chonerator)**

[![Chonerator on a yellow page: a list of songs, a difficulty slider drawn as a wave, and the tab of a two-guitar riff in the style of Story by CHON](docs/screenshot.png)](https://www.ryanroberts.dev/chonerator)

It copies how a song is played (hand shapes, picking, how the chords move, what the second guitar does), never its notes.
Most songs are by CHON; there are also nods to Polyphia, Covet, American Football, Animals as Leaders and
Dance Gavin Dance. Made by a fan, not affiliated with any of them.

A static web app (no server) with a tab player, and the same engine on the command line.

```bash
bun install
bun dev                                    # the web app
bun run build                              # static site in build/, for any static host
BASE_PATH=/chonerator bun run build       # the same, for a subfolder of another site
bun run check                              # types
bun test
```

```bash
bun riff                                   # one random 16-bar riff in out/
bun riff --song otterslide --key "E major" --difficulty 4 --count 5
bun riff --seed 42 --midi --tab            # also write MIDI and print the tab
bun demos                                  # rebuild demos/, one riff per song
```

| Option | Values |
| --- | --- |
| `--song` | `storey`, `broswood`, `peas`, `otterslide`, `bubblebream`, `floofy`, `toast`, `planecod`, `shibainuya`, `nevermint`, `decafo`, `lemonpie` |
| `--difficulty` | 1 (gentle) to 5 (show off) |
| `--key` | e.g. `"E major"`, `"C# minor"`; left out, one that suits the song |
| `--mood` | `dreamy`, `warm`, `melancholic`, `bright`, `nocturnal`, `restless`; left out, the song's own kind of chords |
| `--bars` | 4, 8 or 16 (16 = an A and a B section) |
| `--standard` | a 6-string in standard tuning, for songs that use something else |
| `--tempo`, `--seed`, `--count`, `--out` | |
| `--loop` | leave out the final ringing chord |

The same options and seed always recreate the same riff, until the engine itself changes. Shared links rely on this:
a link holds the settings, the seed and each rewrite, not the notes, so an engine change makes old links open a different riff.

## How it works

1. `vibes.ts` holds one recipe per song: tempo, tuning, chord loops, hand shapes and picking patterns for each part.
   **This is the file to edit to change a song or add one.** Patterns are written as gestures ("bass, up the chord, pull
   down") rather than notes; the header of `patterns.ts` explains the notation.
2. `harmony.ts` picks a four-bar chord loop from the recipe, or one for the chosen mood.
3. `voicings.ts` searches the fretboard for playable grips and chains them so the hand moves little and the top note sings.
4. `realize.ts` turns gestures into frets within reach of the current grip; `sweep.ts` lays out swept arpeggios.
5. `lead.ts` writes the second guitar's leads and harmonies.
6. `critic.ts` scores 24 takes on playability, melodic leaps, clashes and variety; the best one wins.

`rerollBars` in `index.ts` rewrites chosen bars over the same chords.

| Where | What |
| --- | --- |
| `src/lib/engine` | The engine. No dependencies. |
| `src/lib/export` | Riff to alphaTex, then `.gp` or `.mid` through alphaTab |
| `src/lib/player.svelte.ts` | Drawing and playback through alphaTab |
| `src/lib/link.ts` | Share links |
| `src/lib/labels.ts` | App name, song names and colours |
| `src/lib/prefs.svelte.ts` | Whether the chord chart is shown, remembered in the browser |
| `src/routes/+page.svelte` | The page |
| `patches/` | Fix for an alphaTab 1.8.1 bug that drew chord names over palm-mute marks; `bun install` applies it |

## License

[MIT](LICENSE). It builds on [alphaTab](https://alphatab.net) (MPL-2.0; our one-line change to it is in `patches/`)
and the [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) typeface (OFL-1.1). The guitar sounds come from the
Sonivox soundfont that ships with alphaTab.
