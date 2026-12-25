const KEY = 'chords';

/** Whether the chord chart is on screen. Remembered between visits. */
export const prefs = $state({ chords: false });

export function loadPrefs() {
  try {
    prefs.chords = localStorage.getItem(KEY) === 'shown';
  } catch {
    // Storage can be blocked; the default is fine.
  }
}

export function toggleChords() {
  prefs.chords = !prefs.chords;
  try {
    localStorage.setItem(KEY, prefs.chords ? 'shown' : 'hidden');
  } catch {
    // Not remembered this time.
  }
}
