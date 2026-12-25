<script lang="ts">
  import { onMount } from 'svelte';
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import BarMap from '$lib/components/BarMap.svelte';
  import Difficulty from '$lib/components/Difficulty.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Menu from '$lib/components/Menu.svelte';
  import Options from '$lib/components/Options.svelte';
  import Songs from '$lib/components/Songs.svelte';
  import Transport from '$lib/components/Transport.svelte';
  import { type Riff, type RiffParams, TUNINGS, VIBE_IDS, type VibeId, generateRiff, randomSeed, rerollBars, vibeOf } from '$lib/engine';
  import { APP_NAME, type Pins, SONGS, SOURCE_URL } from '$lib/labels';
  import { type Recipe, cook, fromHash, toHash } from '$lib/link';
  import { Player } from '$lib/player.svelte';
  import { loadPrefs, prefs } from '$lib/prefs.svelte';

  const player = new Player();
  let sheet: HTMLElement;

  let riff = $state.raw<Riff | null>(null);
  let kept = $state<boolean[]>([]);
  let notice = $state('');
  let copied = $state(false);
  let pins = $state<Pins>({ key: null, tempo: null });
  const made = $derived(page.state.made ?? 0);

  const song = $derived(riff && vibeOf(riff.params.vibe));
  const sleeve = $derived(SONGS[riff?.params.vibe ?? VIBE_IDS[0]].colour);

  $effect(() => {
    // Set on the root so it also fills the space revealed by overscrolling, and the browser's own bars on phones.
    document.documentElement.style.setProperty('--sleeve', sleeve);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', sleeve);
  });

  onMount(() => {
    loadPrefs();
    void start();
    return () => player.destroy();
  });

  async function start() {
    try {
      await player.mount(sheet);
    } catch (e) {
      console.error(e);
      player.error = "The tab player couldn't start in this browser. Try a recent version of Chrome, Safari or Firefox.";
      return;
    }
    openLink();
  }

  /** Opens whatever riff the address describes, or writes a first one. */
  function openLink() {
    const recipe = fromHash(location.hash);
    if (recipe) return show(cook(recipe));
    if (location.hash.length > 1) notice = "That link isn't a riff we can open, so here's a new one.";
    const first = generateRiff({ vibe: VIBE_IDS[0], bars: 8, ending: true });
    show(first);
    location.replace(`#${toHash(first)}`);
  }

  function show(next: Riff, start?: { bar?: number; play?: boolean }) {
    const sameBars = riff?.params.seed === next.params.seed && riff.params.bars === next.params.bars;
    riff = next;
    if (!sameBars) kept = Array(next.params.bars).fill(false);
    void player.load(next, start).catch((e) => {
      console.error(e);
      player.error = "This riff couldn't be drawn. Press Generate to write another.";
    });
  }

  function publish(next: Riff, start?: { bar?: number; play?: boolean }) {
    notice = '';
    pushState(`#${toHash(next)}`, { made: made + 1 });
    show(next, start);
  }

  /** Writes a new riff in the feel of a song, and plays it. */
  function generate(vibe: VibeId) {
    if (!riff) return;
    // Each song has its own natural speed, so a chosen tempo only lasts within one song.
    if (vibe !== riff.params.vibe) pins.tempo = null;
    const { complexity, bars, mood, tuning } = riff.params;
    publish(
      generateRiff({ vibe, complexity, bars, mood, tuning, ending: true, seed: randomSeed(), key: pins.key ?? undefined, tempo: pins.tempo ?? undefined }),
      { play: true },
    );
  }

  /** Changes one option of this riff, keeping the same seed so it stays as close as it can. */
  function adjust(change: Partial<RiffParams>) {
    if (!riff) return;
    const recipe: Recipe = { params: { ...riff.params, ...change }, rerolls: change.bars ? [] : riff.rerolls };
    kept = Array(recipe.params.bars).fill(false);
    publish(cook(recipe), { bar: change.bars ? 0 : player.bar });
  }

  function rewrite() {
    if (!riff) return;
    const bars = kept.flatMap((k, bar) => (k ? [] : [bar]));
    publish(rerollBars(riff, { seed: randomSeed(), bars, guitars: 'both' }), { bar: bars[0] });
  }

  function onhashchange() {
    // Our own changes are already on screen; anything else is Back, Forward or a pasted link.
    if (riff && location.hash === `#${toHash(riff)}`) return;
    notice = '';
    openLink();
  }

  async function save(kind: 'gp' | 'mid') {
    if (!riff) return;
    const { toGuitarPro, toMidi } = await import('$lib/export/files');
    const bytes = kind === 'gp' ? toGuitarPro(riff) : toMidi(riff);
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: kind === 'gp' ? 'application/octet-stream' : 'audio/midi' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${SONGS[riff.params.vibe].name} - ${riff.title} (${riff.key.name}, ${riff.params.tempo} bpm).${kind}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      notice = 'Your browser blocked copying. Copy the address from the address bar instead; it opens this exact riff.';
    }
  }

  function onkeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (event.key !== ' ' || target.closest('button, input, a') || !player.ready) return;
    event.preventDefault();
    player.toggle();
  }
</script>

<svelte:head>
  <title>{riff ? `${SONGS[riff.params.vibe].name}: ${riff.title}, ${APP_NAME}` : APP_NAME}</title>
  <meta name="description" content="A CHON tribute that writes new two-guitar riffs in the feel of songs you love. Pick a song, set how hard it should be, then play the tab in your browser or download it for Guitar Pro." />
</svelte:head>

<svelte:window {onhashchange} {onkeydown} />

<div class="app">
  <main>
    <div class="top">
      <h1>{APP_NAME}</h1>
      <div class="actions">
        {#if made > 0}
          <button type="button" class="button undo" aria-label="Back to the previous riff" title="Back to the previous riff" onclick={() => history.back()}><Icon name="undo" /></button>
        {/if}
        <Options {riff} {player} bind:pins onadjust={adjust} />
        <Menu label="Download" icon="download" disabled={!riff}>
          {#snippet children(close)}
            <button type="button" class="item" onclick={() => { void save('gp'); close(); }}>Guitar Pro</button>
            <button type="button" class="item" onclick={() => { void save('mid'); close(); }}>MIDI</button>
            <button type="button" class="item" onclick={copyLink}><span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span></button>
          {/snippet}
        </Menu>
      </div>
    </div>

    <Songs current={riff?.params.vibe} onpick={generate} />

    <div class="controls">
      <Difficulty value={riff?.params.complexity ?? 3} disabled={!riff} onchoose={(complexity) => adjust({ complexity })} />
      <button
        type="button" class="generate" disabled={!riff}
        onclick={(e) => {
          if (e.detail) e.currentTarget.blur();
          if (riff) generate(riff.params.vibe);
        }}
      >Generate</button>
    </div>

    {#if notice}<p class="notice" role="status">{notice}</p>{/if}
    {#if player.error}<p class="notice" role="alert">{player.error}</p>{/if}

    <section class="paper" aria-label="Tab">
      {#if riff && song}
        <div class="caption">
          <h2>Vibe simulator: {song.song} by {song.artist}</h2>
          <p>{riff.key.name}, {riff.params.tempo} bpm{#if riff.tuning !== 'standard'}, {#if TUNINGS[riff.tuning].open.length > 7}7-string{', '}{/if}tuned {TUNINGS[riff.tuning].name}{/if}</p>
        </div>
        {#if prefs.chords}<BarMap {riff} bind:kept current={player.bar} onrewrite={rewrite} />{/if}
      {/if}
      <div class={['sheet', { drawing: player.drawing }]} aria-busy={player.drawing} bind:this={sheet}></div>
    </section>

    <footer>
      <p>Made by a fan. Not affiliated with CHON or any other band here.</p>
      <a href={SOURCE_URL} target="_blank" rel="noopener" aria-label="Source code on GitHub" title="Source code on GitHub"><Icon name="github" size={22} /></a>
    </footer>
  </main>
  <Transport {player} />
</div>

<style>
  :global(html) { background: var(--sleeve); transition: background-color 0.35s; }
  .app { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; }
  main {
    flex: 1; width: 100%; max-width: var(--page); margin: 0 auto; padding: 1rem var(--gutter) 1.5rem;
    display: grid; align-content: start; grid-template-columns: minmax(0, 1fr);
  }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.75rem; }
  h1 { font-size: clamp(2.125rem, 6vw, 3.5rem); line-height: 1; font-weight: 800; font-stretch: 82%; letter-spacing: -0.035em; }
  .actions { display: flex; margin-right: -0.8rem; }
  .undo { width: 2.75rem; padding: 0; }

  .controls { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 1rem clamp(1.5rem, 4vw, 3rem); margin: 1rem 0 1.5rem; }
  .generate { min-height: 3.5rem; padding: 0 2rem; font-size: 1.25rem; font-weight: 700; letter-spacing: -0.01em; background: var(--ink); color: var(--paper); border: 0; border-radius: var(--radius); }
  .generate:hover:not(:disabled) { background: color-mix(in srgb, var(--ink) 86%, var(--paper)); }
  .generate:active:not(:disabled) { translate: 0 1px; }

  .notice { margin-bottom: 1rem; padding: 0.75rem 1rem; background: var(--ink); color: var(--paper); border-radius: var(--radius); }

  .paper { padding: 1.1rem clamp(0.6rem, 2vw, 1.5rem) 0.75rem; background: var(--paper); }
  .caption { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 2rem; padding: 0 0.35rem; }
  h2 { font-size: 1.125rem; font-weight: 700; letter-spacing: -0.01em; }
  .caption p { color: var(--soft); font-variant-numeric: tabular-nums; }
  .sheet { min-height: 24rem; margin-top: 1rem; transition: opacity 0.15s; }
  .sheet.drawing { opacity: 0.35; }

  footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 0.75rem; font-size: 0.9375rem; }
  footer a { display: grid; place-items: center; flex: none; width: 2.75rem; height: 2.75rem; margin-right: -0.7rem; border-radius: 50%; color: var(--ink); }
  footer a:hover { background: color-mix(in srgb, var(--ink) 12%, transparent); }

  @media (max-width: 700px) {
    .controls { grid-template-columns: minmax(0, 1fr); margin-bottom: 1.25rem; }
    .paper { margin-inline: calc(-1 * var(--gutter)); }
  }
</style>
