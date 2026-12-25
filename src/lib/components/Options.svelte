<script lang="ts">
  import { MOODS, type Mood, type Riff, type RiffParams, TUNINGS, vibeOf } from '$lib/engine';
  import { MINOR_TONICS, MOOD_NAMES, type Pins, TONICS } from '$lib/labels';
  import type { Player } from '$lib/player.svelte';
  import { prefs, toggleChords } from '$lib/prefs.svelte';
  import Choices from './Choices.svelte';
  import Menu from './Menu.svelte';
  import Slider from './Slider.svelte';

  interface Props {
    riff: Riff | null;
    player: Player;
    /** Choices that carry over to the next riff. Left alone, the song decides. */
    pins: Pins;
    onadjust: (change: Partial<RiffParams>) => void;
  }
  let { riff, player, pins = $bindable(), onadjust }: Props = $props();

  const LIKE_SONG = '';
  const KEYS = [
    { name: 'major', items: TONICS.map((t) => ({ value: `${t} major`, label: t })) },
    { name: 'minor', items: MINOR_TONICS.map((t) => ({ value: `${t} minor`, label: t })) },
  ];
  const MOOD_ITEMS = [{ items: [{ value: LIKE_SONG, label: 'Like the song' }, ...MOODS.map((m) => ({ value: m as string, label: MOOD_NAMES[m] }))] }];
  const LENGTHS = [{ items: ([4, 8, 16] as const).map((n) => ({ value: n, label: `${n} bars` })) }];

  /** Tempo while the slider is being dragged; the riff changes once it's let go. */
  let dragged = $state<number | null>(null);

  function pin<K extends keyof Pins>(name: K, value: NonNullable<Pins[K]>) {
    pins[name] = value as Pins[K];
    if (riff && riff.params[name] !== value) onadjust({ [name]: value });
  }
</script>

{#snippet unpin(name: keyof Pins, close: () => void)}
  {#if pins[name] !== null}
    <hr />
    <button type="button" class="item" onclick={() => { pins[name] = null; close(); }}>Let the next song pick</button>
  {/if}
{/snippet}

<Menu label="Options" disabled={!riff}>
  {#if riff}
    {const params = $derived(riff.params)}
    {const bpm = $derived(dragged ?? params.tempo)}
    {const own = $derived(vibeOf(params.vibe).tuning)}
    <div class="row">
      <span>Key</span>
      <Menu quiet name="Key" label={params.key}>
        {#snippet children(close)}
          <Choices label="Key" groups={KEYS} columns={4} value={params.key} onchoose={(key, refocus) => { pin('key', key); close(refocus); }} />
          {@render unpin('key', close)}
        {/snippet}
      </Menu>
    </div>
    <div class="row">
      <span>Tempo</span>
      <Menu quiet name="Tempo" label="{params.tempo} bpm">
        {#snippet children(close)}
          <div class="tempo">
            <output>{bpm} bpm</output>
            <Slider
              min={Math.min(60, params.tempo)} max={Math.max(170, params.tempo)} value={bpm} aria-label="Tempo" aria-valuetext="{bpm} bpm"
              oninput={(e) => (dragged = e.currentTarget.valueAsNumber)}
              onchange={(e) => { pin('tempo', e.currentTarget.valueAsNumber); dragged = null; }}
            />
          </div>
          {@render unpin('tempo', close)}
        {/snippet}
      </Menu>
    </div>
    <div class="row">
      <span>Mood</span>
      <Menu quiet name="Mood" label={params.mood ? MOOD_NAMES[params.mood] : 'Like the song'}>
        {#snippet children(close)}
          <Choices label="Mood" groups={MOOD_ITEMS} value={params.mood ?? LIKE_SONG} onchoose={(mood, refocus) => { onadjust({ mood: (mood || null) as Mood | null }); close(refocus); }} />
        {/snippet}
      </Menu>
    </div>
    <div class="row">
      <span>Length</span>
      <Menu quiet name="Length" label="{params.bars} bars">
        {#snippet children(close)}
          <Choices label="Length" groups={LENGTHS} value={params.bars} onchoose={(bars, refocus) => { onadjust({ bars }); close(refocus); }} />
        {/snippet}
      </Menu>
    </div>
    {#if own !== 'standard'}
      <label>
        <span>{own === 'seven' ? '6-string guitar' : 'Standard tuning'}<small>The song uses {own === 'seven' ? 'a 7-string' : TUNINGS[own].name}</small></span>
        <input type="checkbox" checked={params.tuning === 'standard'} onchange={(e) => onadjust({ tuning: e.currentTarget.checked ? 'standard' : 'song' })} />
      </label>
    {/if}
    <hr />
    <label>Chord chart <input type="checkbox" checked={prefs.chords} onchange={toggleChords} /></label>
    <label>Guitar 1 <input type="checkbox" checked={player.shown !== 'second'} onchange={() => player.toggleGuitar('first')} /></label>
    <label>Guitar 2 <input type="checkbox" checked={player.shown !== 'first'} onchange={() => player.toggleGuitar('second')} /></label>
    <label>Standard notation <input type="checkbox" checked={player.notation} onchange={player.toggleNotation} /></label>
  {/if}
</Menu>

<style>
  .row { display: flex; align-items: center; justify-content: space-between; gap: 2rem; padding: 0 0.65rem; }
  .tempo { width: 15rem; padding: 0.5rem 0.65rem; }
  output { display: block; font-size: 1.25rem; font-weight: 650; font-variant-numeric: tabular-nums; }
  small { display: block; font-size: 0.875rem; color: var(--soft); }
</style>
