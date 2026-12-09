<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The digit keys (docs/design.md, "Keys and tools"): each shows its digit and how many are still to
  place; spotlit in amber, finished with a check, and "Note" in notes mode.
-->
<script lang="ts">
  import { countOf } from "../../game/position";
  import type { Play } from "../../game/play.svelte";
  import { fill, type Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";

  interface Props {
    play: Play;
    m: Catalogue;
  }

  const { play, m }: Props = $props();

  const DIGITS = [1, 2, 3, 4, 5, 6];
</script>

<div class="keys" role="group" aria-label={m["keys.label"]}>
  {#each DIGITS as digit (digit)}
    {@const left = 6 - countOf(play.position, digit)}
    <button
      class="key"
      class:spot={play.spotlight === digit}
      class:done={left <= 0}
      type="button"
      aria-label={left <= 0 ? fill(m["key.allPlaced"], { digit }) : fill(m["key.left"], { digit, left })}
      onclick={() => {
        play.press(digit);
      }}
    >
      {digit}
      {#if play.notesMode}
        <span class="caption">{m["key.note"]}</span>
      {:else if left <= 0}
        <Icon name="check" size={12} stroke={3} />
      {:else}
        <span class="caption">×{left}</span>
      {/if}
    </button>
  {/each}
</div>

<style>
  .keys {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
  }

  .key {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 58px;
    padding: 0;
    background: var(--panel);
    border: 1px solid rgba(56, 225, 255, 0.55);
    color: var(--cyan);
    font-family: var(--font);
    font-size: 25px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
  }

  .caption {
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .key:hover {
    border-color: var(--cyan);
  }

  .key:active {
    background: var(--cyan-fill);
  }

  .spot {
    background: rgba(255, 178, 62, 0.12);
    border: 1.5px solid var(--amber);
    color: var(--amber);
  }

  .spot .caption {
    color: var(--amber);
  }

  .done {
    background: none;
    border-color: var(--line-soft);
    color: var(--dim);
  }
</style>
