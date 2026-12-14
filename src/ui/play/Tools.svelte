<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The tools (docs/design.md, "Keys and tools"): Undo, Erase, Notes, Color, Check, Hint. Outlined;
  Hint is the one solid amber button; Notes and Color show when they're on. Hint asks the engine
  worker, which the screen owns, so it comes in as `onhint`. One row of six on a phone; a 3×2 block
  beside the board when held sideways (mockup 14); on desktop two columns of wide buttons, each with
  its keyboard shortcut (mockup 16).
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import type { Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";

  interface Props {
    play: Play;
    m: Catalogue;
    onhint: () => void;
    form?: "row" | "block" | "list";
  }

  const { play, m, onhint, form = "row" }: Props = $props();
</script>

<div class="tools {form}" role="group" aria-label={m["tools.label"]}>
  <button
    class="tool"
    type="button"
    disabled={!play.canUndo}
    aria-keyshortcuts="Z"
    onclick={() => {
      play.undo();
    }}
  >
    <Icon name="undo" size={20} />{m["tool.undo"]}
    {#if form === "list"}<kbd aria-hidden="true">{m["shortcut.undo"]}</kbd>{/if}
  </button>
  <button
    class="tool"
    type="button"
    aria-keyshortcuts="Delete"
    onclick={() => {
      play.erase();
    }}
  >
    <Icon name="erase" size={20} />{m["tool.erase"]}
    {#if form === "list"}<kbd aria-hidden="true">{m["shortcut.erase"]}</kbd>{/if}
  </button>
  <button
    class="tool"
    class:on={play.notesMode}
    type="button"
    aria-pressed={play.notesMode}
    aria-keyshortcuts="N"
    onclick={() => {
      play.toggleNotes();
    }}
  >
    <Icon name="notes" size={20} />{m["tool.notes"]}
    {#if form === "list"}<kbd aria-hidden="true">{m["shortcut.notes"]}</kbd>{/if}
  </button>
  <button
    class="tool"
    class:on={play.colorOpen}
    type="button"
    aria-pressed={play.colorOpen}
    onclick={() => {
      play.toggleColor();
    }}
  >
    <Icon name="color" size={20} />{m["tool.color"]}
  </button>
  <button
    class="tool"
    type="button"
    aria-keyshortcuts="C"
    onclick={() => {
      play.check();
    }}
  >
    <Icon name="check" size={20} />{m["tool.check"]}
    {#if form === "list"}<kbd aria-hidden="true">{m["shortcut.check"]}</kbd>{/if}
  </button>
  <button class="tool hint" type="button" disabled={play.solved} aria-keyshortcuts="H" onclick={onhint}>
    <Icon name="hint" size={20} />{m["tool.hint"]}
    {#if form === "list"}<kbd aria-hidden="true">{m["shortcut.hint"]}</kbd>{/if}
  </button>
</div>

<style>
  .tools {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
  }

  .tool {
    display: flex;
    flex-direction: column;
    gap: 5px;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 56px;
    padding: 0 2px;
    overflow: hidden;
    background: none;
    border: 1px solid rgba(56, 225, 255, 0.35);
    color: var(--text);
    font-family: var(--font);
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.06em;
    line-height: 1;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
  }

  .block {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  /* The smallest phones (F-0012): narrower gaps keep the tools 44 px wide at 320 px. */
  @media (max-width: 359px) {
    .row {
      gap: 4px;
    }
  }

  .block .tool {
    height: 74px;
  }

  .list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .list .tool {
    flex-direction: row;
    gap: 12px;
    justify-content: flex-start;
    height: 52px;
    padding: 0 12px 0 14px;
    font-size: 14px;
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

  .hint kbd {
    border-color: var(--ground);
    color: var(--ground);
  }

  .tool:disabled kbd {
    border-color: var(--line-soft);
    color: var(--dim);
  }

  .tool :global(svg) {
    color: var(--cyan);
  }

  @media (hover: hover) {
    .tool:hover {
      border-color: var(--cyan);
    }
  }

  .tool:active,
  .on {
    background: var(--cyan-fill);
  }

  .on {
    border: 1.5px solid var(--cyan);
  }

  .hint {
    background: var(--amber);
    border: 0;
    color: var(--ground);
  }

  .hint :global(svg) {
    color: var(--ground);
  }

  .tool:disabled {
    background: none;
    border: 1px solid var(--line-soft);
    color: var(--dim);
    cursor: default;
  }

  .tool:disabled :global(svg) {
    color: var(--dim);
  }
</style>
