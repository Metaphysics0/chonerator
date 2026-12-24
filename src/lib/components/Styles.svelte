<script lang="ts">
  import { STYLES, type Style } from '$lib/engine';
  import { STYLE_INFO } from '$lib/labels';
  import { prefs, toggle } from '$lib/prefs.svelte';
  import Icon from './Icon.svelte';

  let { current, onpick }: { current: Style | undefined; onpick: (style: Style) => void } = $props();

  const shown = $derived(prefs.styles ? STYLES : STYLES.filter((s) => s === (current ?? 'chord-melody')));
</script>

<div class={['styles', { open: prefs.styles }]} role="group" aria-label="Write a riff">
  {#each shown as style (style)}
    {const { name, about, tint } = $derived(STYLE_INFO[style])}
    <button
      type="button" class="style" style:--own={tint} title={about} disabled={!current}
      aria-current={current === style} aria-label={current === style ? `${name}, write another` : name}
      onclick={(e) => {
        // After a mouse click, Space should play the riff rather than write another.
        if (e.detail) e.currentTarget.blur();
        onpick(style);
      }}
    >
      {name}{#if current === style}<Icon name="again" size={18} />{/if}
    </button>
  {/each}
  <button type="button" class="more" aria-expanded={prefs.styles} disabled={!current} onclick={() => toggle('styles')}>
    {prefs.styles ? 'Fewer' : 'All styles'}<span class="chevron"><Icon name="chevron" size={16} /></span>
  </button>
</div>

<style>
  .styles { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  button { display: flex; align-items: center; justify-content: center; gap: 0.45rem; min-height: 2.75rem; padding: 0 0.9rem; white-space: nowrap; border: 0; border-radius: var(--radius); }
  .style { background: var(--panel); font-weight: 600; transition: background-color 0.15s, color 0.15s; }
  .style:hover:not(:disabled) { background: color-mix(in srgb, var(--own) 22%, var(--panel)); color: var(--own); }
  .style:active:not(:disabled) { background: color-mix(in srgb, var(--own) 36%, var(--panel)); }
  .style[aria-current='true'], .style[aria-current='true']:hover:not(:disabled) { background: var(--own); color: var(--on-tint); }
  .style[aria-current='true']:active :global(svg) { transform: rotate(60deg); }
  .more { gap: 0.25rem; padding: 0 0.6rem; background: none; color: var(--soft); }
  .more:hover:not(:disabled) { color: var(--text); }
  .chevron { display: grid; transition: transform 0.15s; }
  .open .chevron { transform: rotate(180deg); }

  @media (max-width: 600px) {
    .open { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .open .more { grid-column: 1 / -1; }
  }
</style>
