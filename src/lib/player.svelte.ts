import type { AlphaTabApi, rendering } from '@coderline/alphatab';
import { base } from '$app/paths';
import type { Riff } from './engine';
import { BAR } from './engine/types';
import { addReverb } from './reverb';

type BeatBounds = rendering.BeatBounds;

/** Height of the player bar that covers the bottom of the page. */
const PLAYER_BAR = 80;

/** The tab is drawn onto white paper. Same colours as in app.css. */
const INK = '#16243f';
const SOFT = '#55617a';

type Shown = 'both' | 'first' | 'second';

/** Reactive wrapper around alphaTab: draws the tab and plays it. */
export class Player {
  ready = $state(false);
  drawing = $state(true);
  playing = $state(false);
  error = $state('');
  /** Bar under the playhead. */
  bar = $state(0);
  seconds = $state(0);
  length = $state(0);
  speed = $state(1);
  looping = $state(true);
  metronome = $state(false);
  muted = $state([false, false]);
  shown = $state<Shown>('both');
  notation = $state(false);
  hasRange = $state(false);

  #api: AlphaTabApi | null = null;
  #element: HTMLElement | null = null;
  /** Where the line being played sits in the tab, to scroll once per line. */
  #line = -1;
  #lib: typeof import('@coderline/alphatab') | null = null;
  #hasReverb = false;
  #resumeAt: { tick: number; play: boolean } | null = null;

  async mount(element: HTMLElement) {
    const lib = await import('@coderline/alphatab');
    this.#lib = lib;
    this.#element = element;
    const settings = new lib.Settings();
    settings.core.enableLazyLoading = false;
    settings.core.fontDirectory = `${base}/font/`;
    settings.display.scale = 0.95;
    settings.display.padding = [0, 8];
    settings.display.staveProfile = lib.StaveProfile.Tab;
    settings.notation.rhythmMode = lib.TabRhythmMode.ShowWithBars;
    const E = lib.NotationElement;
    for (const hidden of [E.ScoreTitle, E.ScoreSubTitle, E.GuitarTuning, E.TrackNames, E.EffectTempo, E.EffectDynamics, E.EffectLetRing]) {
      settings.notation.elements.set(hidden, false);
    }
    const colour = (hex: string) => lib.model.Color.fromJson(hex)!;
    const r = settings.display.resources;
    r.mainGlyphColor = colour(INK);
    r.secondaryGlyphColor = colour(SOFT);
    r.staffLineColor = colour('#a9b3c4');
    r.barSeparatorColor = colour('#7f8aa0');
    r.barNumberColor = colour(SOFT);
    r.scoreInfoColor = colour(INK);
    settings.player.playerMode = lib.PlayerMode.EnabledSynthesizer;
    settings.player.soundFont = `${base}/soundfont/sonivox.sf3`;

    const api = new lib.AlphaTabApi(element, settings);
    this.#api = api;
    api.isLooping = this.looping;
    api.customScrollHandler = {
      forceScrollTo: (beat) => this.#follow(beat),
      onBeatCursorUpdating: (beat) => this.#follow(beat),
      [Symbol.dispose]() {},
    };
    api.renderStarted.on(() => (this.drawing = true));
    api.renderFinished.on(() => (this.drawing = false));
    api.playerReady.on(() => {
      this.ready = true;
      this.#connectReverb();
      this.#applyMutes();
      const resume = this.#resumeAt;
      this.#resumeAt = null;
      if (!resume) return;
      api.tickPosition = resume.tick;
      if (resume.play) api.play();
    });
    api.playerStateChanged.on((e) => {
      this.playing = e.state === lib.synth.PlayerState.Playing;
      this.#line = -1;
    });
    api.playerPositionChanged.on((e) => {
      this.bar = Math.floor(e.currentTick / BAR);
      this.seconds = e.currentTime / 1000;
      this.length = e.endTime / 1000;
    });
    api.playbackRangeChanged.on((e) => (this.hasRange = !!e.playbackRange));
    api.player?.soundFontLoadFailed.on(() => (this.error = 'The guitar sound failed to load, so playback is off. Reload the page to try again.'));
    api.error.on((e) => {
      console.error(e);
      this.error = 'The tab player ran into a problem. Reload the page to try again.';
    });
  }

  /** Shows a riff, ready at the given bar. Music that is already playing carries on with the new riff. */
  async load(riff: Riff, { bar = 0, play = false } = {}) {
    const { toScore } = await import('./export/files');
    if (!this.#api) return;
    play ||= this.playing || !!this.#resumeAt?.play;
    if (this.playing) this.#api.pause();
    this.clearRange();
    this.hasRange = false;
    this.bar = bar;
    this.#line = -1;
    this.#resumeAt = { tick: bar * BAR, play };
    this.#api.renderScore(toScore(riff), this.#trackIndexes());
  }

  destroy() {
    this.#api?.destroy();
    this.#api = null;
  }

  toggle = () => this.#api?.playPause();

  seek(seconds: number) {
    if (this.#api) this.#api.timePosition = seconds * 1000;
  }

  setSpeed(speed: number) {
    this.speed = speed;
    if (this.#api) this.#api.playbackSpeed = speed;
  }

  toggleLoop = () => {
    this.looping = !this.looping;
    if (this.#api) this.#api.isLooping = this.looping;
  };

  clearRange = () => {
    if (!this.#api) return;
    this.#api.playbackRange = null;
    this.#api.clearPlaybackRangeHighlight();
  };

  /** Loops the bar under the playhead: the touch-screen stand-in for dragging a selection. */
  loopBar = () => {
    if (!this.#api) return;
    this.#api.playbackRange = { startTick: this.bar * BAR, endTick: (this.bar + 1) * BAR };
    if (!this.looping) this.toggleLoop();
  };

  /** A click on every beat, with a bar of count-in before playback starts. */
  toggleMetronome = () => {
    this.metronome = !this.metronome;
    if (this.#api) this.#api.metronomeVolume = this.#api.countInVolume = this.metronome ? 0.7 : 0;
  };

  /** Keeps the line being played on screen. Scrolls once per line, so it never fights someone looking around. */
  #follow(beat: BeatBounds) {
    if (!this.playing || !this.#element) return;
    const line = beat.barBounds.masterBarBounds.realBounds;
    if (line.y === this.#line) return;
    this.#line = line.y;
    const room = innerHeight - PLAYER_BAR;
    const top = this.#element.getBoundingClientRect().top + line.y;
    if (top >= 0 && top + line.h <= room) return;
    // Back at the first line, show the whole page again if there's room for both.
    const onPage = scrollY + top;
    const target = onPage + line.h <= room ? 0 : onPage - 16;
    scrollTo({ top: target, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  toggleMute(guitar: number) {
    this.muted[guitar] = !this.muted[guitar];
    this.#applyMutes();
  }

  /** Shows or hides one guitar's tab. Hiding the only one on screen swaps to the other. */
  toggleGuitar(guitar: 'first' | 'second') {
    const other = guitar === 'first' ? 'second' : 'first';
    this.shown = this.shown === other ? 'both' : other;
    const tracks = this.#api?.score?.tracks;
    if (tracks) this.#api!.renderTracks(this.#trackIndexes().map((i) => tracks[i]));
  }

  toggleNotation = () => {
    this.notation = !this.notation;
    if (!this.#api || !this.#lib) return;
    this.#api.settings.display.staveProfile = this.notation ? this.#lib.StaveProfile.ScoreTab : this.#lib.StaveProfile.Tab;
    this.#api.updateSettings();
    this.#api.render();
  };

  #trackIndexes = () => (this.shown === 'both' ? [0, 1] : [this.shown === 'first' ? 0 : 1]);

  #applyMutes() {
    this.#api?.score?.tracks.forEach((track, i) => this.#api!.changeTrackMute([track], this.muted[i]));
  }

  #connectReverb() {
    if (this.#hasReverb) return;
    const context = (this.#api?.player?.output as { context?: unknown } | undefined)?.context;
    if (!(context instanceof AudioContext)) return;
    addReverb(context);
    this.#hasReverb = true;
  }
}
