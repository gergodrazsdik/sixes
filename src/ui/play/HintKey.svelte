<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The key to what a hint draws (HintOverlay.svelte): each symbol beside what it means. Short, in one
  wrapping line, under a hint with only the symbols its step uses; long, as a list, in How to play.
-->
<script lang="ts">
  import type { Catalogue } from "../../i18n/messages";
  import type { KeyItem } from "./hintDrawing";

  interface Props {
    m: Catalogue;
    items: readonly KeyItem[];
    /** How to play's list, with a sentence each. */
    long?: boolean;
  }

  const { m, items, long = false }: Props = $props();
</script>

{#snippet ring(x: number, y: number, r: number)}
  <circle class="ring" cx={x} cy={y} {r} />
{/snippet}

<ul class={["key", { long }]}>
  {#each items as item (item)}
    <li>
      <svg class="glyph" viewBox="0 0 36 20" width="36" height="20" aria-hidden="true">
        {#if item === "unit"}
          <rect class="unit" x="2" y="2" width="32" height="16" />
        {:else if item === "ring"}
          {@render ring(18, 10, 7)}
        {:else if item === "strong" || item === "weak"}
          <line class={["link", { weak: item === "weak" }]} x1="10" y1="10" x2="26" y2="10" />
          {@render ring(6, 10, 4.5)}
          {@render ring(30, 10, 4.5)}
        {:else if item === "elim" || item === "done"}
          <path class={item} d="M13 5L23 15M23 5L13 15" />
        {:else if item === "beam"}
          <rect class="veil" x="20" y="1" width="15" height="18" />
          <line class="beam" x1="3" y1="10" x2="33" y2="10" />
        {:else}
          <rect class="target" x="9" y="1" width="18" height="18" />
          <text class="ghost" x="18" y="10.5">3</text>
        {/if}
      </svg>
      <span>{long ? m[`keyLong.${item}`] : m[`key.${item}`]}</span>
    </li>
  {/each}
</ul>

<style>
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin: 0;
    padding: 0;
    color: var(--muted);
    font-size: 12px;
    list-style: none;
  }

  .key.long {
    flex-direction: column;
    gap: 10px;
    color: var(--text);
    font-size: 14px;
    line-height: 1.4;
  }

  li {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .long li {
    gap: 12px;
  }

  .glyph {
    flex-shrink: 0;
    overflow: visible;
  }

  .key:not(.long) .glyph {
    width: 28px;
    height: 16px;
  }

  .unit {
    fill: none;
    stroke: var(--amber);
    stroke-dasharray: 5 4;
    stroke-width: 1.5;
  }

  .ring {
    fill: rgba(255, 178, 62, 0.12);
    stroke: var(--amber);
    stroke-width: 1.8;
  }

  .link {
    stroke: var(--amber);
    stroke-linecap: round;
    stroke-width: 2.2;
  }

  .link.weak {
    stroke-dasharray: 3 3;
    stroke-width: 1.8;
  }

  .elim {
    stroke: var(--paint-red);
    stroke-linecap: round;
    stroke-width: 2.2;
  }

  .done {
    stroke: var(--muted);
    stroke-linecap: round;
    stroke-width: 1.5;
  }

  .veil {
    fill: rgba(143, 184, 201, 0.18);
  }

  .beam {
    stroke: var(--amber);
    stroke-dasharray: 1 5;
    stroke-linecap: round;
    stroke-width: 2.5;
  }

  .target {
    fill: rgba(255, 178, 62, 0.14);
    stroke: var(--amber);
    stroke-width: 1.5;
  }

  .ghost {
    fill: var(--amber);
    font-family: var(--font);
    font-size: 13px;
    font-weight: 600;
    text-anchor: middle;
    dominant-baseline: central;
  }
</style>
