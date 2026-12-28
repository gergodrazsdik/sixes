<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The colour popup (docs/design.md, "Keys and tools"; mockup 05): laid over the digit keys while
  Color is on. Six swatches and "no colour"; a pick adds a colour to the selected cells, or takes it
  off if they all have it (its swatch is ticked then), and "no colour" takes them all off (T-0046).
  The popup stays for the next pick. Color again, or Esc, closes it.
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import type { Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";
  import { COLORS } from "./colors";

  interface Props {
    play: Play;
    m: Catalogue;
    /** Over the keys' 3×2 block: four by two. */
    block?: boolean;
  }

  const { play, m, block = false }: Props = $props();
</script>

<div class={["popup", { block }]} role="group" aria-label={m["colors.label"]}>
  {#each COLORS as name, i (name)}
    <button
      class="swatch"
      type="button"
      aria-label={m[`color.${name}`]}
      aria-pressed={play.hasColor(i + 1)}
      style:--hue="var(--paint-{name})"
      style:--swatch="var(--paint-{name}-swatch)"
      onclick={() => {
        play.paint(i + 1);
      }}
    >
      {#if play.hasColor(i + 1)}<span class="tick"><Icon name="check" size={18} stroke={3} /></span>{/if}
    </button>
  {/each}
  <button
    class="swatch none"
    type="button"
    aria-label={m["color.none"]}
    onclick={() => {
      play.paint(0);
    }}
  >
    <Icon name="none" size={20} stroke={2.2} />
  </button>
</div>

<style>
  .popup {
    position: absolute;
    inset: -7px -6px;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 7px;
    padding: 8px;
    background: var(--panel);
    border: 1.5px solid var(--cyan);
    box-shadow: 0 0 18px rgba(56, 225, 255, 0.4);
  }

  .block {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .swatch {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 44px;
    padding: 0;
    background: var(--swatch);
    border: 1.5px solid var(--hue);
    cursor: pointer;
  }

  /* On a chip of the ground, so it reads on every swatch. */
  .tick {
    display: flex;
    padding: 3px;
    background: var(--ground);
    color: var(--text);
  }

  @media (hover: hover) {
    .swatch:hover {
      box-shadow: 0 0 10px var(--hue);
    }
  }

  .none {
    background: var(--ground);
    border: 1px solid var(--line);
    color: var(--muted);
  }

  @media (hover: hover) {
    .none:hover {
      border-color: var(--cyan);
      box-shadow: none;
    }
  }
</style>
