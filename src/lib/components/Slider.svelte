<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  let { min, max, value, ...rest }: HTMLInputAttributes & { min: number; max: number; value: number } = $props();
</script>

<input type="range" {min} {max} {value} style:--at="{(100 * (value - min)) / (max - min)}%" {...rest} />

<style>
  input {
    appearance: none; flex: 1; width: 100%; min-width: 0; height: 1.75rem; margin: 0; cursor: pointer;
    background: linear-gradient(to right, currentColor var(--at), color-mix(in srgb, currentColor 28%, transparent) var(--at)) center / 100% 4px no-repeat;
  }
  input::-webkit-slider-thumb { appearance: none; width: 1rem; height: 1rem; background: currentColor; border: 0; border-radius: 50%; }
  input::-moz-range-thumb { width: 1rem; height: 1rem; background: currentColor; border: 0; border-radius: 50%; }
  input:disabled { cursor: not-allowed; opacity: 0.5; }
</style>
