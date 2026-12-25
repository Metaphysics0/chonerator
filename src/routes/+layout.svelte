<script lang="ts">
  import '@fontsource-variable/bricolage-grotesque/standard.css';
  import '../app.css';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

{@render children()}
