<script lang="ts">
  import { VIBE_IDS, type VibeId } from '$lib/engine';
  import { SONGS } from '$lib/labels';

  let { current, onpick }: { current: VibeId | undefined; onpick: (vibe: VibeId) => void } = $props();

  /** On phones the line-up scrolls sideways, so bring the picked song into view. */
  function reveal(id: VibeId) {
    return (button: HTMLElement) => {
      if (id !== current) return;
      const row = button.parentElement!;
      row.scrollTo({ left: button.offsetLeft - (row.clientWidth - button.clientWidth) / 2 });
    };
  }
</script>

<div class="songs" role="group" aria-label="Songs">
  {#each VIBE_IDS as id (id)}
    <button
      type="button" disabled={!current} aria-pressed={current === id} {@attach reveal(id)}
      onclick={(e) => {
        // After a mouse click, Space should play the riff rather than write another.
        if (e.detail) e.currentTarget.blur();
        onpick(id);
      }}
    >{SONGS[id].name}</button>
  {/each}
</div>

<style>
  .songs { position: relative; display: flex; flex-wrap: wrap; gap: 0 0.2rem; margin-inline: -0.55rem; }
  button {
    min-height: 2.6rem; padding: 0 0.55rem; white-space: nowrap; background: none; border: 0; border-radius: var(--radius);
    font-size: 1.375rem; font-weight: 650; letter-spacing: -0.02em; line-height: 1;
  }
  button:hover:not(:disabled, [aria-pressed='true']) { background: color-mix(in srgb, var(--ink) 12%, transparent); }
  button[aria-pressed='true'] { background: var(--ink); color: var(--sleeve); }
  button:disabled { opacity: 1; }

  @media (max-width: 700px) {
    .songs {
      display: grid; grid-auto-flow: column; grid-template-rows: repeat(2, auto); grid-auto-columns: max-content; justify-items: start;
      margin-inline: calc(-1 * var(--gutter)); padding: 3px calc(var(--gutter) - 0.55rem); overflow-x: auto; scrollbar-width: none;
    }
    button { min-height: 2.75rem; font-size: 1.25rem; }
  }
</style>
