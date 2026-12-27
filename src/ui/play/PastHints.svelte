<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Past hints (T-0043; docs/design.md, "Keys and tools"): beside Fill notes in the footer once the
  game has had a hint, it shows the newest again, free; the hint panel then browses the others.
  Outlined like Fill notes, with how many there are.
-->
<script lang="ts">
  import type { Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";

  interface Props {
    m: Catalogue;
    count: number;
    /** Desktop: larger text. */
    wide?: boolean;
    onclick: () => void;
  }

  const { m, count, wide = false, onclick }: Props = $props();
</script>

<button class={["past", { wide }]} type="button" {onclick}>
  <Icon name="hint" size={20} />
  <span>{m["action.pastHints"]}</span>
  <span class="count">{count}</span>
</button>

<style>
  .past {
    display: flex;
    flex-shrink: 0;
    gap: 8px;
    align-items: center;
    justify-content: center;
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
    white-space: nowrap;
    cursor: pointer;
  }

  .past :global(svg) {
    color: var(--cyan);
  }

  .count {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .wide {
    height: 52px;
    font-size: 14px;
  }

  @media (hover: hover) {
    .past:hover {
      border-color: var(--cyan);
    }
  }

  .past:active {
    background: var(--cyan-fill);
  }
</style>
