<script lang="ts" module>
  const SOLID = {
    play: 'M8 5.5v13l10.5-6.5z',
    // GitHub's mark, from Octicons (MIT), scaled up from its 16-unit grid.
    github: 'M12 0c6.63 0 12 5.37 12 12a12.02 12.02 0 0 1-8.175 11.385c-.6.12-.825-.255-.825-.57 0-.405.015-1.695.015-3.3 0-1.125-.375-1.845-.81-2.22 2.67-.3 5.475-1.32 5.475-5.925 0-1.32-.465-2.385-1.23-3.225.12-.3.54-1.53-.12-3.18 0 0-1.005-.33-3.3 1.23-.96-.27-1.98-.405-3-.405s-2.04.135-3 .405c-2.295-1.545-3.3-1.23-3.3-1.23-.66 1.65-.24 2.88-.12 3.18-.765.84-1.23 1.92-1.23 3.225 0 4.59 2.79 5.625 5.46 5.925-.345.3-.66.825-.765 1.605-.69.315-2.415.825-3.495-.99-.225-.36-.9-1.245-1.845-1.23-1.005.015-.405.57.015.795.51.285 1.095 1.35 1.23 1.695.24.675 1.02 1.965 4.035 1.41 0 1.005.015 1.95.015 2.235 0 .315-.225.675-.825.57A11.993 11.993 0 0 1 0 12C0 5.37 5.37 0 12 0Z',
    pause: 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z',
  };
  const LINE = {
    lock: 'M6.5 11h11v8h-11zM8.5 11V8.5a3.5 3.5 0 0 1 7 0V11',
    again: 'M19 12a7 7 0 1 1-2.2-5.1L19 9M19 4.5V9h-4.5',
    undo: 'M9 5 4.5 9.5 9 14M4.5 9.5H14a5 5 0 0 1 0 10h-3',
    download: 'M12 4.5v10M8 11l4 4 4-4M5 19.5h14',
    chevron: 'm7 10 5 5 5-5',
  };
  export type IconName = keyof typeof SOLID | keyof typeof LINE;
</script>

<script lang="ts">
  let { name, size = 20 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
  {#if name in SOLID}
    <path d={SOLID[name as keyof typeof SOLID]} fill="currentColor" />
  {:else}
    <path d={LINE[name as keyof typeof LINE]} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  {/if}
</svg>
