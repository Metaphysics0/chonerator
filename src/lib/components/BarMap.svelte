<script lang="ts">
  import type { Riff } from '$lib/engine';
  import Icon from './Icon.svelte';

  interface Props {
    riff: Riff;
    kept: boolean[];
    current: number;
    /** Bigger chords, for when the tab is hidden and this is all there is to read. */
    large: boolean;
    onrewrite: () => void;
  }
  let { riff, kept = $bindable(), current, large, onrewrite }: Props = $props();

  const total = $derived(riff.params.bars);
  const loose = $derived(total - kept.filter(Boolean).length);
  const chordsIn = (bar: number) => riff.chords.filter((c) => c.bar === bar).map((c) => c.chord.name);
</script>

<section aria-label="Chords">
  <div class={['bars', { large }]}>
    {#each { length: total }, bar (bar)}
      <button
        type="button" class={['bar', { current: current === bar }]} aria-pressed={kept[bar]}
        aria-label="Keep bar {bar + 1}, {chordsIn(bar).join(' to ')}" title={kept[bar] ? 'Kept when you rewrite' : 'Keep this bar'} onclick={() => (kept[bar] = !kept[bar])}
      >
        {#each chordsIn(bar) as chord, c (c)}<span>{chord}</span>{/each}
        <span class="lock"><Icon name="lock" size={15} /></span>
      </button>
    {/each}
  </div>
  {#if loose === 0}
    <p>You're keeping every bar.</p>
  {:else if loose < total}
    <button type="button" class="button rewrite" onclick={onrewrite}>{loose === 1 ? 'Rewrite the other bar' : `Rewrite the other ${loose} bars`}</button>
  {/if}
</section>

<style>
  .bars { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; }
  .bar {
    position: relative; display: flex; flex-wrap: wrap; align-content: center; column-gap: 0.6rem; min-height: 2.75rem; padding: 0.3rem 0.75rem;
    text-align: left; font-weight: 600; font-size: 0.9375rem; line-height: 1.25; background: var(--panel); border: 1px solid transparent; border-radius: 6px;
  }
  .bar:hover { background: var(--raised); }
  .bar[aria-pressed='true'] { background: color-mix(in srgb, var(--tint) 24%, var(--panel)); }
  .bar.current { border-color: var(--tint); }
  .large { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .large .bar { min-height: 5.5rem; padding-inline: 1.1rem; font-size: 1.5rem; }
  /* The padlock hints that a bar can be kept: on hover with a mouse, faintly at all times on touch. */
  .lock { position: absolute; top: 0.25rem; right: 0.25rem; display: grid; color: var(--soft); opacity: 0; }
  .bar:is(:hover, :focus-visible) .lock { opacity: 0.8; }
  .bar[aria-pressed='true'] .lock { color: var(--tint); opacity: 1; }
  .rewrite, p { margin-top: 0.6rem; }
  p { color: var(--soft); }
  @media (pointer: coarse) { .bar[aria-pressed='false'] .lock { opacity: 0.35; } }
  @media (max-width: 600px) { .lock { top: 0.1rem; right: 0.1rem; scale: 0.8; } }

  @media (max-width: 1100px) { .bars { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 600px) { .bar { padding: 0.35rem 0.5rem; font-size: 0.875rem; } .large .bar { padding-inline: 0.6rem; font-size: 1.0625rem; } }
</style>
