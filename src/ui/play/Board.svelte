<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The board (docs/design.md, "The board"): clues, the player's digits in magenta, notes in a 3×2
  grid, the selected cell, its row, column and box, and the digit spotlight. A grid with one tab
  stop: Tab enters it, the arrows move (PlayScreen), and focus follows the selection.
-->
<script lang="ts">
  import { hasNote, isClue, noteDigits, sees, valueAt } from "../../game/position";
  import type { Play } from "../../game/play.svelte";
  import { fill, type Catalogue } from "../../i18n/messages";

  interface Props {
    play: Play;
    m: Catalogue;
  }

  const { play, m }: Props = $props();

  const SIX = [0, 1, 2, 3, 4, 5];
  const cellEls: HTMLElement[] = [];
  /** The cell that takes the tab stop: the selected one, else the first. */
  const tabCell = $derived(play.selected ?? 0);

  function label(cell: number): string {
    const p = play.position;
    const digit = valueAt(p, cell);
    const notes = noteDigits(p, cell);
    const content = digit
      ? fill(isClue(p, cell) ? m["cell.clue"] : m["cell.yours"], { digit })
      : notes.length
        ? fill(m["cell.notes"], { digits: notes.join(" ") })
        : m["cell.empty"];
    return fill(m["board.cell"], { row: Math.floor(cell / 6) + 1, col: (cell % 6) + 1, content });
  }

  // Focus follows the selection while the board (or nothing) has focus, so arrows are announced.
  $effect(() => {
    const selected = play.selected;
    if (selected === null) return;
    const active = document.activeElement;
    if (!active || active === document.body || active.closest(".board")) cellEls[selected]?.focus();
  });
</script>

<div class="board" role="grid" aria-label={m["board.label"]}>
  {#each SIX as row (row)}
    <div class="row" role="row">
      {#each SIX as col (col)}
        {@const cell = row * 6 + col}
        {@const digit = valueAt(play.position, cell)}
        {@const selected = play.selected === cell}
        <div
          bind:this={cellEls[cell]}
          class="cell"
          class:clue={isClue(play.position, cell)}
          class:peer={play.selected !== null && sees(cell, play.selected)}
          class:spot={play.spotlight !== null && digit === play.spotlight}
          class:selected
          class:box-right={col === 2}
          class:box-bottom={row === 1 || row === 3}
          role="gridcell"
          tabindex={cell === tabCell ? 0 : -1}
          aria-selected={selected}
          aria-label={label(cell)}
          onclick={() => {
            play.select(cell);
          }}
          onkeydown={() => {
            /* keys are handled for the whole screen (PlayScreen) */
          }}
        >
          {#if digit}
            <span class="digit">{digit}</span>
          {:else}
            <span class="notes" aria-hidden="true">
              {#each SIX as i (i)}
                {@const d = i + 1}
                {@const noted = hasNote(play.position, cell, d)}
                <span class="note" class:lit={noted && play.spotlight === d}>{noted ? d : ""}</span>
              {/each}
            </span>
          {/if}
        </div>
      {/each}
    </div>
  {/each}
</div>

<style>
  .board {
    container-type: inline-size;
    display: grid;
    background: var(--panel);
    border: 1.5px solid var(--cyan);
    box-shadow: var(--glow-board);
  }

  .row {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .cell {
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1;
    border-right: 1px solid var(--line-soft);
    border-bottom: 1px solid var(--line-soft);
    cursor: pointer;
    user-select: none;
  }

  .row .cell:last-child {
    border-right: 0;
  }

  .row:last-child .cell {
    border-bottom: 0;
  }

  /* The lines between the 2×3 boxes. */
  .box-right {
    border-right: 1.5px solid var(--cyan);
  }

  .box-bottom {
    border-bottom: 1.5px solid var(--cyan);
  }

  .peer {
    background: rgba(56, 225, 255, 0.07);
  }

  .spot {
    background: rgba(255, 178, 62, 0.16);
  }

  .selected {
    background: rgba(255, 61, 154, 0.2);
    box-shadow: inset 0 0 0 2px var(--magenta);
  }

  /* The focus ring, inside the cell: outside it would cover the neighbours. */
  .cell:focus-visible {
    outline-offset: -6px;
  }

  /* 29 px on a phone's 350 px board, growing with the board. */
  .digit {
    color: var(--magenta);
    font-size: 8.3cqi;
    font-weight: 500;
    line-height: 1;
    text-shadow: 0 0 10px rgba(255, 61, 154, 0.6);
  }

  .clue .digit {
    color: var(--text);
    font-weight: 600;
    text-shadow: none;
  }

  .notes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 3px;
    width: 82%;
  }

  /* 11.5 px on a phone, 15 px at most on a desktop board. */
  .note {
    color: var(--muted);
    font-size: clamp(11.5px, 3.3cqi, 15px);
    line-height: 1.35;
    text-align: center;
  }

  .note.lit {
    background: var(--amber);
    color: var(--ground);
    font-weight: 700;
  }
</style>
