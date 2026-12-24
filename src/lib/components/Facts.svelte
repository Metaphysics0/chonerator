<script lang="ts">
  import { MOODS, type RiffParams } from '$lib/engine';
  import { LEVELS, MINOR_TONICS, MOOD_NAMES, type Pins, TONICS } from '$lib/labels';
  import Choices from './Choices.svelte';
  import Menu from './Menu.svelte';
  import Slider from './Slider.svelte';

  interface Props {
    params: RiffParams;
    /** Choices that carry over to the next riff. The rest are picked fresh each time. */
    pins: Pins;
    onadjust: (change: Partial<RiffParams>) => void;
  }
  let { params, pins = $bindable(), onadjust }: Props = $props();

  const KEYS = [
    { name: 'major', items: TONICS.map((t) => ({ value: `${t} major`, label: t })) },
    { name: 'minor', items: MINOR_TONICS.map((t) => ({ value: `${t} minor`, label: t })) },
  ];
  const MOOD_ITEMS = [{ items: MOODS.map((m) => ({ value: m, label: MOOD_NAMES[m] })) }];
  const LEVEL_ITEMS = [{ items: ([1, 2, 3, 4, 5] as const).map((n) => ({ value: n, label: LEVELS[n - 1] })) }];
  const LENGTHS = [{ items: ([4, 8, 16] as const).map((n) => ({ value: n, label: `${n} bars` })) }];

  /** Tempo while the slider is being dragged; the riff changes once it's let go. */
  let dragged = $state<number | null>(null);
  const bpm = $derived(dragged ?? params.tempo);

  function pin<K extends keyof Pins>(name: K, value: NonNullable<Pins[K]>) {
    pins[name] = value as Pins[K];
    if (params[name] !== value) onadjust({ [name]: value });
  }
</script>

{#snippet unpin(name: keyof Pins, close: () => void)}
  {#if pins[name] !== null}
    <hr />
    <button type="button" class="item" onclick={() => { pins[name] = null; close(); }}>Any {name} next time</button>
  {/if}
{/snippet}

<div class="facts" role="group" aria-label="Riff options">
  <Menu quiet name="Key" label={params.key} marked={pins.key !== null}>
    {#snippet children(close)}
      <Choices label="Key" groups={KEYS} columns={4} value={params.key} onchoose={(key, refocus) => { pin('key', key); close(refocus); }} />
      {@render unpin('key', close)}
    {/snippet}
  </Menu>
  <Menu quiet name="Mood" label={MOOD_NAMES[params.mood]} marked={pins.mood !== null}>
    {#snippet children(close)}
      <Choices label="Mood" groups={MOOD_ITEMS} value={params.mood} onchoose={(mood, refocus) => { pin('mood', mood); close(refocus); }} />
      {@render unpin('mood', close)}
    {/snippet}
  </Menu>
  <Menu quiet name="Tempo" label="{params.tempo} bpm" marked={pins.tempo !== null}>
    {#snippet children(close)}
      <div class="tempo">
        <output>{bpm} bpm</output>
        <Slider
          min={Math.min(60, params.tempo)} max={Math.max(160, params.tempo)} value={bpm} aria-label="Tempo" aria-valuetext="{bpm} bpm"
          oninput={(e) => (dragged = e.currentTarget.valueAsNumber)}
          onchange={(e) => { pin('tempo', e.currentTarget.valueAsNumber); dragged = null; }}
        />
      </div>
      {@render unpin('tempo', close)}
    {/snippet}
  </Menu>
  <Menu quiet name="Difficulty" label={LEVELS[params.complexity - 1]}>
    {#snippet children(close)}
      <Choices label="Difficulty" groups={LEVEL_ITEMS} value={params.complexity} onchoose={(complexity, refocus) => { onadjust({ complexity }); close(refocus); }} />
    {/snippet}
  </Menu>
  <Menu quiet name="Length" label="{params.bars} bars">
    {#snippet children(close)}
      <Choices label="Length" groups={LENGTHS} value={params.bars} onchoose={(bars, refocus) => { onadjust({ bars }); close(refocus); }} />
    {/snippet}
  </Menu>
</div>

<style>
  .facts { display: flex; flex-wrap: wrap; gap: 0 1.1rem; }
  .tempo { width: 16rem; padding: 0.5rem 0.65rem; }
  output { display: block; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
</style>
