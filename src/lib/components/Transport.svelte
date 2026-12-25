<script lang="ts">
  import type { Player } from '$lib/player.svelte';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';
  import Slider from './Slider.svelte';

  let { player }: { player: Player } = $props();

  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<div class="transport" role="group" aria-label="Playback">
  <div class="inner">
    <button type="button" class="play" aria-label={player.playing ? 'Pause' : 'Play'} disabled={!player.ready} onclick={player.toggle}>
      <Icon name={player.playing ? 'pause' : 'play'} size={26} />
    </button>
    <Slider
      min={0} max={player.length || 1} step="0.01" value={player.seconds} disabled={!player.ready}
      aria-label="Position" aria-valuetext={clock(player.seconds)} oninput={(e) => player.seek(e.currentTarget.valueAsNumber)}
    />
    <span class="time">{clock(player.seconds)}<span class="total">{` / ${clock(player.length)}`}</span></span>
    {#if player.hasRange}<button type="button" class="button whole" onclick={player.clearRange}>Play it all</button>{/if}
    <Menu label={player.speed === 1 ? 'Practice' : `${Math.round(player.speed * 100)}%`} up>
      {#snippet children(close)}
        <label class="speed">
          <span>Speed</span>
          <Slider min={0.5} max={1.25} step="0.05" value={player.speed} aria-valuetext="{Math.round(player.speed * 100)}%" oninput={(e) => player.setSpeed(e.currentTarget.valueAsNumber)} />
          <output>{Math.round(player.speed * 100)}%</output>
        </label>
        <label>Metronome <input type="checkbox" checked={player.metronome} onchange={player.toggleMetronome} /></label>
        <label>Hear guitar 1 <input type="checkbox" checked={!player.muted[0]} onchange={() => player.toggleMute(0)} /></label>
        <label>Hear guitar 2 <input type="checkbox" checked={!player.muted[1]} onchange={() => player.toggleMute(1)} /></label>
        <label>Loop <input type="checkbox" checked={player.looping} onchange={player.toggleLoop} /></label>
        <p class="mouse">To loop a few bars, drag across the tab.</p>
        {#if player.hasRange}
          <button type="button" class="item touch" onclick={() => { player.clearRange(); close(); }}>Play it all</button>
        {:else}
          <button type="button" class="item touch" onclick={() => { player.loopBar(); close(); }}>Loop only bar {player.bar + 1}</button>
        {/if}
      {/snippet}
    </Menu>
  </div>
</div>

<style>
  .transport { position: sticky; bottom: 0; z-index: 1100; background: var(--ink); color: var(--paper); }
  .inner { display: flex; align-items: center; gap: 1rem; max-width: var(--page); margin: 0 auto; padding: 0.6rem var(--gutter); }
  .play { display: grid; place-items: center; width: 3rem; height: 3rem; flex: none; background: var(--sleeve); color: var(--ink); border: 0; border-radius: 50%; }
  .play:hover:not(:disabled) { background: color-mix(in srgb, var(--sleeve) 75%, var(--paper)); }
  .time { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .total { opacity: 0.7; }
  .speed { width: 17rem !important; gap: 0.75rem !important; }
  output { min-width: 2.75rem; text-align: right; font-variant-numeric: tabular-nums; }
  p { padding: 0.35rem 0.65rem 0.5rem; font-size: 0.875rem; color: var(--soft); }
  .touch { display: none !important; }
  @media (pointer: coarse), (max-width: 600px) {
    .mouse { display: none; }
    .touch { display: flex !important; }
  }
  @media (max-width: 600px) {
    .inner { gap: 0.7rem; }
    .total { display: none; }
    .whole { display: none; }
  }
</style>
