<script lang="ts">
  import { onMount } from 'svelte';
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import BarMap from '$lib/components/BarMap.svelte';
  import Facts from '$lib/components/Facts.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Menu from '$lib/components/Menu.svelte';
  import Styles from '$lib/components/Styles.svelte';
  import Transport from '$lib/components/Transport.svelte';
  import { type Riff, type RiffParams, type Style, generateRiff, randomSeed, rerollBars } from '$lib/engine';
  import { APP_NAME, type Pins, SOURCE_URL, STYLE_INFO } from '$lib/labels';
  import { type Recipe, cook, fromHash, toHash } from '$lib/link';
  import { Player } from '$lib/player.svelte';
  import { loadPrefs, prefs, toggle } from '$lib/prefs.svelte';

  const player = new Player();
  let sheet: HTMLElement;

  let riff = $state.raw<Riff | null>(null);
  let kept = $state<boolean[]>([]);
  let notice = $state('');
  let copied = $state(false);
  let pins = $state<Pins>({ key: null, mood: null, tempo: null });
  const made = $derived(page.state.made ?? 0);

  const tint = $derived(STYLE_INFO[riff?.params.style ?? 'chord-melody'].tint);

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
    const first = generateRiff({ bars: 16, ending: true });
    show(first);
    location.replace(`#${toHash(first)}`);
  }

  function show(next: Riff, start?: { bar?: number; play?: boolean }) {
    const sameBars = riff?.params.seed === next.params.seed && riff.params.bars === next.params.bars;
    riff = next;
    if (!sameBars) kept = Array(next.params.bars).fill(false);
    void player.load(next, start).catch((e) => {
      console.error(e);
      player.error = "This riff couldn't be drawn. Pick a style to write another.";
    });
  }

  function publish(next: Riff, start?: { bar?: number; play?: boolean }) {
    notice = '';
    pushState(`#${toHash(next)}`, { made: made + 1 });
    show(next, start);
  }

  /** Writes a new riff and plays it. */
  function pick(style: Style) {
    if (!riff) return;
    // Each style has its own natural speed, so a chosen tempo only lasts within one style.
    if (style !== riff.params.style) pins.tempo = null;
    const { complexity, bars } = riff.params;
    const { key, mood, tempo } = pins;
    publish(
      generateRiff({ style, complexity, bars, ending: true, seed: randomSeed(), key: key ?? undefined, mood: mood ?? undefined, tempo: tempo ?? undefined }),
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
    link.download = `${riff.title} - ${riff.key.name} ${riff.params.tempo}bpm.${kind}`;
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
  <title>{riff ? `${riff.title} · ${APP_NAME}` : `${APP_NAME}: a math rock riff generator`}</title>
  <meta name="description" content="A math rock riff generator. Write original two-guitar riffs with lush 9th chords, from neo-soul to post-hardcore. Play the tab in your browser and download it for Guitar Pro." />
</svelte:head>

<svelte:window {onhashchange} {onkeydown} />

<div class="app" style:--tint={tint}>
  <main>
    <div class="top">
      <strong>{APP_NAME}</strong>
      <div class="actions">
        {#if made > 0}
          <button type="button" class="button undo" aria-label="Back to the previous riff" title="Back to the previous riff" onclick={() => history.back()}><Icon name="undo" /></button>
        {/if}
        <Menu label="View" disabled={!riff}>
          <label>Key and options <input type="checkbox" checked={prefs.options} onchange={() => toggle('options')} /></label>
          <label>Chords <input type="checkbox" checked={prefs.chords} onchange={() => toggle('chords')} /></label>
          <label>Tab <input type="checkbox" checked={prefs.tab} onchange={() => toggle('tab')} /></label>
          <hr />
          <label>Guitar 1 <input type="checkbox" checked={player.shown !== 'second'} disabled={!prefs.tab} onchange={() => player.toggleGuitar('first')} /></label>
          <label>Guitar 2 <input type="checkbox" checked={player.shown !== 'first'} disabled={!prefs.tab} onchange={() => player.toggleGuitar('second')} /></label>
          <label>Standard notation <input type="checkbox" checked={player.notation} disabled={!prefs.tab} onchange={player.toggleNotation} /></label>
        </Menu>
        <Menu label="Download" icon="download" disabled={!riff}>
          {#snippet children(close)}
            <button type="button" class="item" onclick={() => { void save('gp'); close(); }}>Guitar Pro</button>
            <button type="button" class="item" onclick={() => { void save('mid'); close(); }}>MIDI</button>
            <button type="button" class="item" onclick={copyLink}><span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span></button>
          {/snippet}
        </Menu>
      </div>
      <div class="picker"><Styles current={riff?.params.style} onpick={pick} /></div>
    </div>

    {#if notice}<p class="notice" role="status">{notice}</p>{/if}
    {#if player.error}<p class="notice" role="alert">{player.error}</p>{/if}

    <header>
      <h1>{riff?.title ?? 'Writing a riff…'}</h1>
      {#if riff && prefs.options}<Facts params={riff.params} bind:pins onadjust={adjust} />{/if}
    </header>

    {#if riff && prefs.chords}<BarMap {riff} bind:kept current={player.bar} large={!prefs.tab} onrewrite={rewrite} />{/if}

    <div class={['sheet', { drawing: player.drawing, away: !prefs.tab }]} inert={!prefs.tab} aria-busy={player.drawing} bind:this={sheet}></div>

    <footer>
      <a href={SOURCE_URL} target="_blank" rel="noopener" aria-label="Source code on GitHub" title="Source code on GitHub"><Icon name="github" size={22} /></a>
    </footer>
  </main>
  <Transport {player} />
</div>

<style>
  .app { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; }
  main {
    flex: 1; width: 100%; max-width: var(--page); margin: 0 auto; padding: 1rem var(--gutter) 2rem;
    display: grid; align-content: start; grid-template-columns: minmax(0, 1fr);
  }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1.5rem; }
  .top strong { font-size: 1.25rem; font-weight: 750; letter-spacing: -0.01em; }
  .actions { order: 1; display: flex; gap: 0.4rem; margin-left: auto; }
  .undo { width: 2.75rem; padding: 0; }
  .notice { margin-top: 1rem; padding: 0.75rem 1rem; background: var(--raised); border-radius: var(--radius); }

  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 2rem; margin: 1.25rem 0 0.5rem; }
  h1 { font-size: 2.125rem; line-height: 1.05; font-weight: 700; letter-spacing: -0.025em; color: var(--tint); text-wrap: balance; }

  .sheet { min-height: 24rem; margin-top: 1.25rem; transition: opacity 0.15s; }
  .sheet.drawing { opacity: 0.4; }
  /* Kept at full width while hidden, because alphaTab can't draw into a box without one. */
  .sheet.away { height: 0; min-height: 0; margin: 0; overflow: hidden; visibility: hidden; }

  footer { display: flex; justify-content: center; margin-top: 1.5rem; }
  footer a { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%; color: var(--soft); }
  footer a:hover { color: var(--text); }

  @media (max-width: 600px) {
    .top { gap: 0.6rem; }
    .actions { order: 0; }
    .picker { width: 100%; }
    h1 { font-size: 1.875rem; }
  }
</style>
