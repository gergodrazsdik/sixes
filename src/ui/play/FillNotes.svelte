<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Fill notes (T-0041; docs/design.md, "Keys and tools"): a help that notes in every empty cell the
  digits its row, column and box don't have yet, for two minutes. Not a tool: it sits apart from
  them, at the top of the footer, outlined like a tool with its cost in amber. Desktop shows its
  shortcut, F.
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import type { Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";

  interface Props {
    play: Play;
    m: Catalogue;
    /** Desktop: larger text and the shortcut. */
    wide?: boolean;
  }

  const { play, m, wide = false }: Props = $props();
</script>

<button
  class={["fill", { wide }]}
  type="button"
  aria-keyshortcuts="F"
  onclick={() => {
    play.fillNotes();
  }}
>
  <Icon name="fill" size={20} />
  <span>{m["tool.fillNotes"]}</span>
  <span class="cost">{m["tool.fillCost"]}</span>
  {#if wide}<kbd aria-hidden="true">{m["shortcut.fillNotes"]}</kbd>{/if}
</button>

<style>
  .fill {
    display: flex;
    gap: 10px;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 48px;
    padding: 0 14px;
    background: none;
    border: 1px solid rgba(56, 225, 255, 0.35);
    color: var(--text);
    font-family: var(--font);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    line-height: 1;
    text-transform: uppercase;
    cursor: pointer;
  }

  .fill :global(svg) {
    color: var(--cyan);
  }

  .cost {
    color: var(--amber);
  }

  kbd {
    margin-left: auto;
    padding: 4px 8px;
    border: 1px solid var(--line);
    color: var(--muted);
    font-family: var(--font);
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
  }

  /* Desktop: as the tools' list, the label at the left and the shortcut at the right edge. */
  .wide {
    gap: 12px;
    justify-content: flex-start;
    height: 52px;
    font-size: 14px;
  }

  @media (hover: hover) {
    .fill:hover {
      border-color: var(--cyan);
    }
  }

  .fill:active {
    background: var(--cyan-fill);
  }
</style>
