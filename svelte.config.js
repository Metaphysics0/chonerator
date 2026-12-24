import adapter from '@sveltejs/adapter-static';

// Set BASE_PATH=/noodlerator to host the app in a subfolder of another site.
const base = /** @type {'' | `/${string}`} */ (process.env.BASE_PATH ?? '');

/** @type {import('@sveltejs/kit').Config} */
export default {
  kit: {
    adapter: adapter(),
    // Absolute asset paths, so the page works with or without a trailing slash.
    paths: { base, relative: false },
  },
};
