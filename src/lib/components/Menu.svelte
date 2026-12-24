<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon, { type IconName } from './Icon.svelte';

  interface Props {
    label: string;
    /** Read out before the label when the label alone is only a value, like "F# minor". */
    name?: string;
    /** Stands in for the label on narrow screens. */
    icon?: IconName;
    /** Looks like text in a line rather than a button. */
    quiet?: boolean;
    marked?: boolean;
    up?: boolean;
    disabled?: boolean;
    children: Snippet<[close: (refocus?: boolean) => void]>;
  }
  let { label, name, icon, quiet = false, marked = false, up = false, disabled = false, children }: Props = $props();

  const id = $props.id();
  let open = $state(false);
  let root: HTMLElement;
  let trigger: HTMLButtonElement;

  function close(refocus = true) {
    open = false;
    if (refocus) trigger.focus({ preventScroll: true });
    else trigger.blur();
  }

  /** Slides the panel sideways if it would run off the screen. */
  function keepOnScreen(panel: HTMLElement) {
    const { left, right } = panel.getBoundingClientRect();
    const shift = left < 8 ? 8 - left : Math.min(0, document.documentElement.clientWidth - 8 - right);
    panel.style.translate = `${shift}px`;
  }
</script>

<svelte:window
  onpointerdown={(e) => {
    if (open && !root.contains(e.target as Node)) open = false;
  }}
  onkeydown={(e) => {
    if (e.key === 'Escape' && open) close();
  }}
/>

<div
  class="menu" bind:this={root}
  onfocusout={(e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) open = false;
  }}
>
  <button
    type="button" class={quiet ? ['quiet', { marked }] : 'button'} bind:this={trigger} {disabled}
    aria-label={name ? `${name}: ${label}` : icon ? label : undefined} aria-expanded={open} aria-controls={open ? id : undefined}
    onclick={() => (open = !open)}
  >
    {#if icon}<span class="icon"><Icon name={icon} /></span>{/if}
    <span class={{ swaps: icon }}>{label}</span>
    <span class={['chevron', { up, swaps: icon }]}><Icon name="chevron" size={16} /></span>
  </button>
  {#if open}<div {id} class={['panel', { up, quiet }]} {@attach keepOnScreen}>{@render children(close)}</div>{/if}
</div>

<style>
  .menu { position: relative; }
  .chevron { display: grid; color: var(--soft); margin-right: -0.25rem; }
  .chevron.up { transform: rotate(180deg); }
  .icon { display: none; }
  button.quiet { display: flex; align-items: center; gap: 0.2rem; min-height: 2.75rem; padding: 0; white-space: nowrap; background: none; border: 0; border-radius: 4px; color: var(--soft); }
  button.quiet:is(:hover, [aria-expanded='true']) { color: var(--text); }
  button.quiet.marked { color: var(--tint); }

  /* Above alphaTab's cursors, which sit at 1000. */
  .panel {
    position: absolute; right: 0; top: calc(100% + 0.4rem); z-index: 1200; width: max-content; min-width: 13rem; max-width: calc(100vw - 1rem); padding: 0.4rem;
    background: var(--raised); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: 0 12px 28px rgb(10 8 18 / 0.5);
  }
  .panel.quiet { top: 100%; min-width: 11rem; }
  .panel.up { top: auto; bottom: calc(100% + 0.4rem); }

  .panel :global(:is(label, .item)) {
    display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; width: 100%; min-height: 2.6rem; padding: 0 0.65rem;
    background: none; border: 0; border-radius: 6px; text-align: left; cursor: pointer;
  }
  .panel :global(:is(label, .item):hover) { background: color-mix(in srgb, var(--text) 8%, transparent); }
  .panel :global(label:has(:disabled)) { color: var(--soft); cursor: not-allowed; opacity: 0.6; }
  .panel :global(hr) { margin: 0.4rem 0.65rem; border: 0; border-top: 1px solid var(--line); }

  /* On/off switches */
  .panel :global(input[type='checkbox']) {
    appearance: none; flex: none; width: 2.25rem; height: 1.3rem; margin: 0; padding: 0.15rem; cursor: inherit;
    background: var(--line); border-radius: 1rem; transition: background-color 0.15s;
  }
  .panel :global(input[type='checkbox']::before) { content: ''; display: block; height: 100%; aspect-ratio: 1; background: var(--text); border-radius: 50%; transition: translate 0.15s; }
  .panel :global(input[type='checkbox']:checked) { background: var(--tint); }
  .panel :global(input[type='checkbox']:checked::before) { translate: 0.95rem; background: var(--on-tint); }

  @media (max-width: 600px) {
    .icon { display: grid; }
    .swaps { display: none; }
  }
</style>
