import adapter from '@sveltejs/adapter-static';

// Set BASE_PATH=/noodlerator to host the app in a subfolder of another site.
const base = /** @type {'' | `/${string}`} */ (process.env.BASE_PATH ?? '');
// Files go in the same subfolder, so every URL matches a file on any static host.
const pages = `build${base}`;

/** @type {import('@sveltejs/kit').Config} */
export default {
  kit: {
    adapter: adapter({ pages, assets: pages }),
    // Absolute asset paths, so the page works with or without a trailing slash.
    paths: { base, relative: false },
  },
};
