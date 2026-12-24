const KEY = 'view';

/** What's on screen. Remembered between visits. */
export const prefs = $state({ styles: false, options: true, chords: true, tab: true });

export function loadPrefs() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    for (const name of Object.keys(prefs) as (keyof typeof prefs)[]) {
      const value = (saved as Partial<typeof prefs> | null)?.[name];
      if (typeof value === 'boolean') prefs[name] = value;
    }
  } catch {
    // Storage can be blocked or hold something unreadable; the defaults are fine.
  }
}

export function toggle(name: keyof typeof prefs) {
  prefs[name] = !prefs[name];
  // Something always stays on screen: hiding the last of the two brings back the other.
  if (!prefs.chords && !prefs.tab) prefs[name === 'tab' ? 'chords' : 'tab'] = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Not remembered this time.
  }
}
