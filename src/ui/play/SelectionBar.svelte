<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The selection bar (docs/design.md, "Keys and tools"): with several cells selected it takes the
  footer's place, says how many, how to use them, and has Clear.
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import { fill, type Catalogue } from "../../i18n/messages";

  interface Props {
    play: Play;
    m: Catalogue;
  }

  const { play, m }: Props = $props();
</script>

<div class="bar">
  <div class="text">
    <span class="count" role="status">{fill(m["selection.count"], { count: play.chosen.length })}</span>
    <span class="help">{play.colorOpen ? m["selection.helpColor"] : m["selection.help"]}</span>
  </div>
  <button
    class="clear"
    type="button"
    onclick={() => {
      play.clear();
    }}
  >
    {m["selection.clear"]}
  </button>
</div>

<style>
  .bar {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    padding: 6px 6px 6px 14px;
    background: rgba(56, 225, 255, 0.08);
    border: 1px solid var(--cyan);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .count {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    line-height: 1.2;
    text-transform: uppercase;
  }

  .help {
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.3;
  }

  .clear {
    flex-shrink: 0;
    height: 44px;
    padding: 0 14px;
    background: var(--ground);
    border: 1px solid var(--line);
    color: var(--text);
    font-family: var(--font);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    line-height: 1;
    text-transform: uppercase;
    cursor: pointer;
  }

  @media (hover: hover) {
    .clear:hover {
      border-color: var(--cyan);
    }
  }

  .clear:active {
    background: var(--cyan-fill);
  }
</style>
