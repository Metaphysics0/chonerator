declare global {
  namespace App {
    interface PageState {
      /** How many riffs were made before this one in this tab. Undo stops at zero. */
      made?: number;
    }
  }
}

export {};
