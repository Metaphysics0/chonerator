<script lang="ts" generics="T extends string | number">
  interface Props {
    label: string;
    groups: { name?: string; items: { value: T; label: string }[] }[];
    value: T;
    columns?: number;
    /** `byKeyboard` tells the menu whether to take focus back. */
    onchoose: (value: T, byKeyboard: boolean) => void;
  }
  let { label, groups, value, columns = 1, onchoose }: Props = $props();

  const all = $derived(groups.flatMap((g) => g.items));

  function focusChosen(list: HTMLElement) {
    list.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }

  function onkeydown(e: KeyboardEvent & { currentTarget: HTMLElement }) {
    const options = [...e.currentTarget.querySelectorAll<HTMLElement>('[role=option]')];
    const at = options.indexOf(document.activeElement as HTMLElement);
    const steps: Record<string, number> = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: 1, ArrowLeft: -1, Home: -at, End: options.length - 1 - at };
    let next = e.key in steps ? at + steps[e.key] : -1;
    if (/^[a-z]$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Typing a letter jumps to the next choice that starts with it.
      const order = [...options.slice(at + 1), ...options.slice(0, at + 1)];
      next = options.indexOf(order.find((o) => o.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()))!);
    } else if (!(e.key in steps)) return;
    e.preventDefault();
    options[next]?.focus();
  }
</script>

<div role="listbox" aria-label={label} tabindex="-1" style:--columns={columns} {onkeydown} {@attach focusChosen}>
  {#each groups as group (group.name)}
    <div class="group" role="group" aria-label={group.name}>
      {#if group.name}<span class="name" aria-hidden="true">{group.name}</span>{/if}
      {#each group.items as item (item.value)}
        <button
          type="button" role="option" aria-selected={item.value === value} aria-label={group.name ? `${item.label} ${group.name}` : undefined}
          tabindex={item.value === value || (item === all[0] && !all.some((i) => i.value === value)) ? 0 : -1}
          onclick={(e) => onchoose(item.value, e.detail === 0)}
        >{item.label}</button>
      {/each}
    </div>
  {/each}
</div>

<style>
  .group { display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); gap: 2px; }
  .group + .group { margin-top: 0.5rem; }
  .name { text-transform: capitalize; grid-column: 1 / -1; padding: 0.35rem 0.65rem 0.15rem; font-size: 0.875rem; color: var(--soft); }
  button { min-height: 2.5rem; min-width: 3rem; padding: 0 0.65rem; background: none; border: 0; border-radius: 6px; text-align: left; }
  button:hover { background: color-mix(in srgb, var(--text) 8%, transparent); }
  button[aria-selected='true'] { background: var(--tint); color: var(--on-tint); font-weight: 600; }
  button:focus-visible { outline-offset: -2px; outline-color: var(--text); }
</style>
