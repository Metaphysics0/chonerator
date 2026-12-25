<script lang="ts">
  import { LEVELS } from '$lib/labels';

  let { value, disabled, onchoose }: { value: number; disabled: boolean; onchoose: (level: number) => void } = $props();

  /** Level under the thumb while it's being dragged; the riff changes once it's let go. */
  let dragged = $state<number | null>(null);
  const level = $derived(dragged ?? value);
  const at = $derived((level - 1) / (LEVELS.length - 1));

  // A plucked string: still at the gentle end, thrashing by the other.
  const WIDTH = 1000;
  const string = 'M' + Array.from({ length: 501 }, (_, i) => {
    const x = i / 500;
    return `${(x * WIDTH).toFixed(1)} ${(20 - 17 * x ** 1.7 * Math.sin(x ** 1.35 * Math.PI * 30)).toFixed(2)}`;
  }).join('L');

  function commit(next: number) {
    dragged = null;
    if (next !== value) onchoose(next);
  }
</script>

<div class="difficulty">
  <div class="track">
    {#key level}
      <svg viewBox="0 0 {WIDTH} 40" preserveAspectRatio="none" aria-hidden="true" style:--at="{at * 100}%">
        <path d={string} class="rest" /><path d={string} class="reached" />
      </svg>
    {/key}
    <input
      type="range" min="1" max={LEVELS.length} value={level} {disabled} aria-label="Difficulty" aria-valuetext={LEVELS[level - 1]}
      oninput={(e) => (dragged = e.currentTarget.valueAsNumber)} onchange={(e) => commit(e.currentTarget.valueAsNumber)}
    />
  </div>
  <div class="levels" aria-hidden="true">
    {#each LEVELS as name, i (name)}
      <button type="button" tabindex="-1" {disabled} class={{ on: level === i + 1 }} onclick={() => commit(i + 1)}>{name}</button>
    {/each}
  </div>
</div>

<style>
  .difficulty { --thumb: 1.75rem; min-width: 0; }
  .track { position: relative; height: 2.75rem; }
  svg {
    position: absolute; inset: 0 calc(var(--thumb) / 2); width: calc(100% - var(--thumb)); height: 100%; overflow: visible;
    animation: pluck 0.55s linear;
  }
  path { fill: none; stroke: var(--ink); stroke-width: 2.5; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .rest { opacity: 0.3; }
  .reached { clip-path: inset(-10px calc(100% - var(--at)) -10px 0); clip-path: inset(-10px calc(100% - var(--at)) -10px 0) view-box; }
  @keyframes pluck {
    0% { transform: scaleY(1.5); } 15% { transform: scaleY(-1.3); } 30% { transform: scaleY(1.25); } 45% { transform: scaleY(-1.1); }
    60% { transform: scaleY(1.1); } 80% { transform: scaleY(0.95); } 100% { transform: scaleY(1); }
  }

  input { appearance: none; position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; background: none; cursor: pointer; }
  input::-webkit-slider-thumb { appearance: none; width: var(--thumb); height: var(--thumb); background: var(--ink); border: 0; border-radius: 50%; }
  input::-moz-range-thumb { width: var(--thumb); height: var(--thumb); background: var(--ink); border: 0; border-radius: 50%; }
  input:focus-visible { outline: none; }
  input:focus-visible::-webkit-slider-thumb { outline: 2.5px solid var(--ink); outline-offset: 3px; }
  input:focus-visible::-moz-range-thumb { outline: 2.5px solid var(--ink); outline-offset: 3px; }

  /* Each name is centred under its stop; the outer two line up with the ends. */
  .levels { display: flex; justify-content: space-between; }
  button { width: 0; min-height: 1.75rem; display: flex; justify-content: center; padding: 0; background: none; border: 0; white-space: nowrap; line-height: 1.2; }
  button:first-child { justify-content: flex-start; }
  button:last-child { justify-content: flex-end; }
  .on { font-weight: 750; }
  button:disabled { opacity: 1; }
  @media (max-width: 420px) { .levels { font-size: 0.875rem; } }
</style>
