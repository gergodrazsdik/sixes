<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The tools (docs/design.md, "Keys and tools"): Undo, Erase, Notes, Color, Check, Hint. Outlined;
  Hint is the one solid amber button; Notes and Color show when they're on. Hint asks the engine
  worker, which the screen owns, so it comes in as `onhint`.
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import type { Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";

  interface Props {
    play: Play;
    m: Catalogue;
    onhint: () => void;
  }

  const { play, m, onhint }: Props = $props();
</script>

<div class="tools" role="group" aria-label={m["tools.label"]}>
  <button
    class="tool"
    type="button"
    disabled={!play.canUndo}
    onclick={() => {
      play.undo();
    }}
  >
    <Icon name="undo" size={20} />{m["tool.undo"]}
  </button>
  <button
    class="tool"
    type="button"
    onclick={() => {
      play.erase();
    }}
  >
    <Icon name="erase" size={20} />{m["tool.erase"]}
  </button>
  <button
    class="tool"
    class:on={play.notesMode}
    type="button"
    aria-pressed={play.notesMode}
    onclick={() => {
      play.toggleNotes();
    }}
  >
    <Icon name="notes" size={20} />{m["tool.notes"]}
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
    onclick={() => {
      play.check();
    }}
  >
    <Icon name="check" size={20} />{m["tool.check"]}
  </button>
  <button class="tool hint" type="button" disabled={play.solved} onclick={onhint}>
    <Icon name="hint" size={20} />{m["tool.hint"]}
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

  .tool :global(svg) {
    color: var(--cyan);
  }

  .tool:hover {
    border-color: var(--cyan);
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
