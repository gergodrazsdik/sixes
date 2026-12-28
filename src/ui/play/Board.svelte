<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The board (docs/design.md, "The board"): clues, the player's digits in magenta, notes in a 3×2
  grid, the selected cell, its row, column and box, and the digit spotlight. A grid with one tab
  stop: Tab enters it, the arrows move (PlayScreen), and focus follows the selection.

  Several cells (docs/BRIEF.md, "Responsive layout"): drag with a mouse or pen, Ctrl-click (or
  Cmd-click), or Shift with the arrows (PlayScreen). On touch a tap selects one cell and a swipe
  scrolls the page; a long press (250 ms, with a cue filling the cell) and then a drag selects the
  cells it crosses.

  A long press let go on its cell, a right click, or P (PlayScreen) pins the cell or takes the pin off
  (T-0047): its digit stays in the spotlight whatever else is selected.

  A double tap or double click on an empty cell whose notes hold one digit puts that digit in
  (T-0040).

  Hint and Check (design.md, "The board"): a hint's cells in amber, the cells it reads outlined and
  the cells it changes filled, with the candidates it's about as amber blocks and the ones it removes
  struck through (where the player has noted them). Wrong digits after Check are struck through;
  a digit that repeats one its row, column or box already has is red at once (Q-0003).

  Effects (design.md, "Effects"): a canvas over the board plays what each placed digit finished,
  rows and columns first, then the box, then the whole grid, and the firework for a 3 in an empty
  corner. A player's digit grows in as it's placed, as in the proof of concept.

  As it appears, the board finishes the generating board's scan, or sweeps once if there was none
  (T-0030).
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { colorsAt, hasNote, isClue, noteDigits, sees, valueAt } from "../../game/position";
  import type { Play } from "../../game/play.svelte";
  import { fill, type Catalogue } from "../../i18n/messages";
  import { colorNames, paintOf } from "./colors";
  import { createEffects, type Effects } from "./effects";
  import Scan from "./Scan.svelte";
  import HintOverlay from "./HintOverlay.svelte";
  import { drawStep } from "./hintDrawing";
  import { prefs } from "../prefs.svelte";

  interface Props {
    play: Play;
    m: Catalogue;
    /**
     * Milliseconds into the scan's sweep to start the board's one sweep from: where the generating
     * board's was when the puzzle came, or 0 for a whole sweep. Null for none: the board is back
     * after a pause.
     */
    sweepFrom?: number | null;
  }

  const { play, m, sweepFrom = 0 }: Props = $props();

  /** The board sweeps once as it appears; not with motion reduced or off. */
  let sweeping = $state(!prefs.still && untrack(() => sweepFrom) !== null);

  /**
   * What the player had seen before this board appeared. After a pause the board is a new one, and
   * neither the last digit's effects nor Check's flash play again (F-0019).
   */
  const seen = untrack(() => ({ celebration: play.celebration, marks: play.marks }));

  const SIX = [0, 1, 2, 3, 4, 5];
  /** How long a finger rests on a cell before the board starts selecting. */
  const LONG_PRESS_MS = 250;
  /** How far a finger may move during the press before it counts as a swipe. */
  const SLOP_PX = 10;
  /** The most time between the two taps or clicks of a double tap. */
  const DOUBLE_TAP_MS = 350;

  /** Seconds between the stages of a celebration. */
  const STAGE_GAP_S = 0.62;
  const ALL_CELLS = Array.from({ length: 36 }, (_, c) => c);

  const cellEls: HTMLElement[] = [];
  let boardEl: HTMLElement | undefined = $state();
  let fxCanvas: HTMLCanvasElement | undefined = $state();
  let fx: Effects | null = null;
  /** The cell under a finger that is pressing, for the cue. */
  let pressing = $state<number | null>(null);
  /** A mouse or pen button is down on the board. */
  let dragging = false;
  /** Until then, clicks belong to a drag that just ended and are swallowed. */
  let swallowUntil = 0;
  /** A finger is, or was last, on the board: its own long press pins, not the context menu. */
  let byTouch = false;
  /** The last tap or click on a cell, to tell a double tap. */
  let lastTap: { cell: number; at: number } | null = null;
  /** The cell that takes the tab stop: the selected one, else the first. */
  const tabCell = $derived(play.selected ?? 0);

  /** What the current hint shows on each cell. */
  interface HintLook {
    /** A cell the steps read: outlined. */
    readonly read: readonly boolean[];
    /** A cell the steps change (the digit's cell, or one candidates go from): filled. */
    readonly changed: readonly boolean[];
    /** The candidates a step is about (amber blocks), as a mask: bit d-1 for digit d. */
    readonly lit: readonly number[];
    /** The candidates a step removes (struck through), as a mask. */
    readonly struck: readonly number[];
  }

  const hintLook = $derived.by((): HintLook | null => {
    const marks = play.marks;
    if (marks?.kind !== "hint") return null;
    const read = Array.from({ length: 36 }, () => false);
    const changed = read.slice();
    const lit = Array.from({ length: 36 }, () => 0);
    const struck = lit.slice();
    for (const step of marks.steps.slice(play.hintStep, play.hintStep + 1)) {
      if ("place" in step) {
        changed[step.place[0]] = true;
        continue;
      }
      for (const cell of step.cells) {
        read[cell] = true;
        for (const digit of step.digits) lit[cell] = (lit[cell] ?? 0) | (1 << (digit - 1));
      }
      for (const [cell, digit] of step.elims) {
        changed[cell] = true;
        struck[cell] = (struck[cell] ?? 0) | (1 << (digit - 1));
      }
    }
    return { read: read.map((r, cell) => r && !changed[cell]), changed, lit, struck };
  });
  /** The shown step of the hint, drawn over the board. */
  const hintShapes = $derived(
    play.marks?.kind === "hint" ? drawStep(play.marks.steps, play.hintStep, play.marks.position) : [],
  );
  const has = (mask: number | undefined, digit: number): boolean => ((mask ?? 0) & (1 << (digit - 1))) !== 0;
  const wrong = $derived(play.marks?.kind === "check" ? play.marks.wrong : []);
  const clashes = $derived(play.clashes);

  function label(cell: number): string {
    const p = play.position;
    const digit = valueAt(p, cell);
    const notes = noteDigits(p, cell);
    const content = digit
      ? fill(isClue(p, cell) ? m["cell.clue"] : m["cell.yours"], { digit })
      : notes.length
        ? fill(m["cell.notes"], { digits: notes.join(" ") })
        : m["cell.empty"];
    const marked = [
      cell === play.pinned ? m["cell.pinned"] : null,
      ...colorNames(colorsAt(p, cell)).map((name) => m[`color.${name}`]),
      wrong.includes(cell) ? m["cell.wrong"] : clashes[cell] ? m["cell.clash"] : null,
      hintLook?.changed[cell] || hintLook?.read[cell] ? m["cell.hint"] : null,
    ].reduce<string>((text, mark) => (mark ? fill(m["cell.marked"], { content: text, mark }) : text), content);
    return fill(m["board.cell"], { row: Math.floor(cell / 6) + 1, col: (cell % 6) + 1, content: marked });
  }

  function cellAt(x: number, y: number): number | null {
    const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-cell]");
    return cell ? Number(cell.dataset.cell) : null;
  }

  /** A tap or click on a cell: the second on the same cell in a short time places its only note. */
  function tap(cell: number): void {
    const at = performance.now();
    const double = lastTap?.cell === cell && at - lastTap.at < DOUBLE_TAP_MS;
    lastTap = double ? null : { cell, at };
    if (double) play.placeNote(cell);
    else play.select(cell);
  }

  /** A right click, or the keyboard's menu key, pins; Ctrl-click on a Mac selects, as elsewhere. */
  function oncontextmenu(event: MouseEvent): void {
    event.preventDefault();
    if (byTouch || event.ctrlKey || !(event.target instanceof Element)) return;
    const cell = event.target.closest<HTMLElement>("[data-cell]")?.dataset.cell;
    if (cell !== undefined) play.togglePin(Number(cell));
  }

  function onpointerdown(event: PointerEvent): void {
    byTouch = event.pointerType === "touch";
    if (event.pointerType === "touch" || event.button !== 0) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell === null) return;
    if ((event.ctrlKey || event.metaKey) && play.selected !== null) {
      lastTap = null;
      play.toggle(cell);
    } else tap(cell);
    dragging = true;
    swallowUntil = Infinity;
  }

  function onpointermove(event: PointerEvent): void {
    if (!dragging) return;
    const cell = cellAt(event.clientX, event.clientY);
    if (cell !== null && !play.isChosen(cell)) play.extend(cell);
  }

  function endDrag(): void {
    if (!dragging) return;
    dragging = false;
    swallowUntil = performance.now() + 300;
  }

  /** A click that ends a drag or a long press isn't a tap: neither the cell nor the page sees it. */
  function onclickcapture(event: MouseEvent): void {
    if (performance.now() < swallowUntil) event.stopPropagation();
    swallowUntil = 0;
  }

  // Touch has listeners of its own: once selecting has started, a move must cancel scrolling.
  $effect(() => {
    const board = boardEl;
    if (!board) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let start: { x: number; y: number } | null = null;
    /** The cell held long enough: a drag from it selects, letting go pins it. */
    let held: number | null = null;
    let selecting = false;

    const reset = (): void => {
      clearTimeout(timer);
      pressing = null;
      start = null;
      held = null;
      selecting = false;
    };
    const ontouchstart = (event: TouchEvent): void => {
      reset();
      const touch = event.touches[0];
      if (event.touches.length !== 1 || !touch) return;
      const cell = cellAt(touch.clientX, touch.clientY);
      if (cell === null) return;
      start = { x: touch.clientX, y: touch.clientY };
      pressing = cell;
      timer = setTimeout(() => {
        held = cell;
      }, LONG_PRESS_MS);
    };
    const ontouchmove = (event: TouchEvent): void => {
      const touch = event.touches[0];
      if (!touch) return;
      if (held !== null) {
        event.preventDefault();
        const cell = cellAt(touch.clientX, touch.clientY);
        if (cell === null || (!selecting && cell === held)) return;
        if (!selecting) {
          selecting = true;
          pressing = null;
          play.select(held);
        }
        if (!play.isChosen(cell)) play.extend(cell);
      } else if (start && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > SLOP_PX) reset();
    };
    const ontouchend = (): void => {
      if (held !== null) {
        swallowUntil = performance.now() + 300;
        if (!selecting) play.togglePin(held);
      }
      reset();
    };

    board.addEventListener("touchstart", ontouchstart, { passive: true });
    board.addEventListener("touchmove", ontouchmove, { passive: false });
    board.addEventListener("touchend", ontouchend);
    board.addEventListener("touchcancel", reset);
    return () => {
      reset();
      board.removeEventListener("touchstart", ontouchstart);
      board.removeEventListener("touchmove", ontouchmove);
      board.removeEventListener("touchend", ontouchend);
      board.removeEventListener("touchcancel", reset);
    };
  });

  $effect(() => {
    if (!fxCanvas || !boardEl) return;
    const effects = createEffects(fxCanvas, boardEl, () => prefs.still);
    fx = effects;
    return () => {
      effects.destroy();
      fx = null;
    };
  });

  // Play what each placed digit finished, as the proof of concept's enter() does.
  $effect(() => {
    const c = play.celebration;
    if (!c || c === seen.celebration || !fx) return;
    const els = (cells: readonly number[]): HTMLElement[] =>
      cells.map((cell) => cellEls[cell]).filter((el) => el !== undefined);
    let at = 0;
    for (const [stage, group] of [c.lines, c.boxes, c.solved ? [ALL_CELLS] : []].entries()) {
      if (!group.length) continue;
      for (const cells of group) {
        fx.outline(els(cells), at, stage === 2);
        if (c.inOrder.includes(cells))
          fx.count(
            els(cells).flatMap((el) => el.querySelector(".digit") ?? []),
            at,
          );
      }
      at += STAGE_GAP_S;
    }
    const from = cellEls[c.cell];
    if (c.firework && from) fx.firework(from);
  });

  // Focus follows the selection while the board, the view's heading or nothing has focus, so arrows
  // are announced.
  $effect(() => {
    const selected = play.selected;
    if (selected === null) return;
    const active = document.activeElement;
    if (!active || active === document.body || active.tagName === "H1" || active.closest(".board"))
      cellEls[selected]?.focus();
  });
</script>

<svelte:window {onpointermove} onpointerup={endDrag} onpointercancel={endDrag} {onclickcapture} />

<div class="stage">
  <div
    bind:this={boardEl}
    class="board"
    role="grid"
    aria-label={m["board.label"]}
    aria-multiselectable="true"
    tabindex="-1"
    style:--press-ms="{LONG_PRESS_MS}ms"
    {onpointerdown}
    {oncontextmenu}
  >
    <!-- The hint's lines, under the cells, so digits and notes stay on top. -->
    <HintOverlay shapes={hintShapes} cells={cellEls} layer="under" />
    {#each SIX as row (row)}
      <div class="row" role="row">
        {#each SIX as col (col)}
          {const cell = $derived(row * 6 + col)}
          {const digit = $derived(valueAt(play.position, cell))}
          {const chosen = $derived(play.isChosen(cell))}
          {const colors = $derived(colorNames(colorsAt(play.position, cell)))}
          <div
            bind:this={cellEls[cell]}
            class={[
              "cell",
              {
                clue: isClue(play.position, cell),
                peer: !play.several && play.selected !== null && sees(cell, play.selected),
                spot: play.spotlight !== null && digit === play.spotlight,
                selected: chosen && !play.several,
                chosen: chosen && play.several,
                pinned: play.pinned === cell,
                pressing: pressing === cell,
                tinted: colors.length > 0,
                wrong: wrong.includes(cell),
                clash: clashes[cell] && !wrong.includes(cell),
                "box-right": col === 2,
                "box-bottom": row === 1 || row === 3,
              },
            ]}
            data-cell={cell}
            role="gridcell"
            tabindex={cell === tabCell ? 0 : -1}
            aria-selected={chosen}
            aria-label={label(cell)}
            onclick={() => {
              tap(cell);
            }}
            onkeydown={() => {
              /* keys are handled for the whole screen (PlayScreen) */
            }}
          >
            {#if colors.length}
              <span class="paint" style:background={paintOf(colors)} aria-hidden="true"></span>
            {/if}
            {#if wrong.includes(cell) && play.marks !== seen.marks}
              <!-- A new Check makes a new marks object, so the flash plays again. -->
              {#key play.marks}<span class="flash" aria-hidden="true"></span>{/key}
            {/if}
            {#if digit}
              <span class="digit">{digit}</span>
            {:else}
              <span class="notes" aria-hidden="true">
                {#each SIX as i (i)}
                  {const d = $derived(i + 1)}
                  {const noted = $derived(hasNote(play.position, cell, d))}
                  <span
                    class={[
                      "note",
                      {
                        lit: noted && play.spotlight === d,
                        read: noted && has(hintLook?.lit[cell], d),
                        struck: noted && has(hintLook?.struck[cell], d),
                      },
                    ]}
                  >
                    {noted ? d : ""}
                  </span>
                {/each}
              </span>
            {/if}
          </div>
        {/each}
      </div>
    {/each}
  </div>
  {#if sweeping}
    <Scan
      once
      from={sweepFrom ?? 0}
      onend={() => {
        sweeping = false;
      }}
    />
  {/if}
  <HintOverlay shapes={hintShapes} cells={cellEls} layer="over" />
  <canvas bind:this={fxCanvas} class="fx" aria-hidden="true"></canvas>
</div>

<style>
  .stage {
    position: relative;
  }

  /* The effects canvas reaches FX_PAD (16 px) past the board, so sparks can leave it. */
  .fx {
    position: absolute;
    top: -16px;
    left: -16px;
    width: calc(100% + 32px);
    height: calc(100% + 32px);
    pointer-events: none;
  }

  .board {
    position: relative;
    /* The colours' z-index stays inside the board. */
    isolation: isolate;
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
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1;
    border-right: 1px solid var(--line-soft);
    border-bottom: 1px solid var(--line-soft);
    cursor: pointer;
    user-select: none;
    -webkit-touch-callout: none;
    /* A double tap places a note (T-0040): it mustn't zoom. Pinching still does. */
    touch-action: manipulation;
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

  .chosen {
    background: var(--cyan-fill);
    box-shadow: inset 0 0 0 2px var(--cyan);
  }

  /* The pinned cell (T-0047): magenta corners, inside the outline a selection adds. */
  .pinned::after {
    --corner: linear-gradient(var(--magenta) 0 0);
    position: absolute;
    inset: 4px;
    background:
      var(--corner) 0 0 / 28% 2.5px,
      var(--corner) 0 0 / 2.5px 28%,
      var(--corner) 100% 0 / 28% 2.5px,
      var(--corner) 100% 0 / 2.5px 28%,
      var(--corner) 0 100% / 28% 2.5px,
      var(--corner) 0 100% / 2.5px 28%,
      var(--corner) 100% 100% / 28% 2.5px,
      var(--corner) 100% 100% / 2.5px 28%;
    background-repeat: no-repeat;
    content: "";
    pointer-events: none;
  }

  /* The long-press cue grows into the look of a selected cell. */
  .pressing {
    background: rgba(56, 225, 255, 0.08);
    box-shadow: inset 0 0 0 1px var(--line);
    animation: press var(--press-ms) linear both;
  }

  @keyframes press {
    from {
      background: transparent;
      box-shadow: inset 0 0 0 0 var(--cyan);
    }

    to {
      background: var(--cyan-fill);
      box-shadow: inset 0 0 0 2px var(--cyan);
    }
  }

  /*
   * A colour's tint replaces the cell's fill; outlines stay on top (design.md, "The board"). It lies
   * under the hint's lines, which are under the cells (F-0018).
   */
  .tinted {
    background: transparent;
  }

  .paint {
    position: absolute;
    inset: 0;
    z-index: -1;
  }

  .tinted .digit {
    color: var(--on-tint-digit);
  }

  .tinted .note {
    color: var(--on-tint-note);
  }

  /* A hint's step (design.md, "The board"): HintOverlay draws it; its candidates read stronger. */
  .note.read {
    color: var(--amber);
    font-weight: 700;
  }

  .note.struck {
    color: var(--text);
    font-weight: 700;
  }

  /*
   * A wrong digit after Check (Q-0003): a red cell with a red outline and a red digit, and the cell
   * flashes three times. A digit that repeats one in its row, column or box is red.
   */
  .wrong,
  .wrong.tinted {
    background: var(--paint-red-tint);
    box-shadow: inset 0 0 0 2px var(--paint-red);
  }

  /* The selection stays visible on a wrong cell. */
  .wrong.selected {
    box-shadow: inset 0 0 0 2px var(--magenta);
  }

  .wrong .digit,
  .clash .digit {
    color: var(--paint-red);
    text-shadow: 0 0 10px rgba(255, 90, 90, 0.6);
  }

  /* Above the flash. */
  .wrong .digit {
    position: relative;
  }

  .flash {
    position: absolute;
    inset: 0;
    background: var(--paint-red);
    opacity: 0;
    pointer-events: none;
    animation: flash 1s linear both;
  }

  @keyframes flash {
    0%,
    12%,
    33%,
    45%,
    66%,
    78% {
      opacity: 0.6;
    }

    22%,
    55%,
    100% {
      opacity: 0;
    }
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

  /* A player's digit grows in as it's placed (the proof of concept's ink). */
  .cell:not(.clue) .digit {
    animation: ink 160ms ease-out;
  }

  @keyframes ink {
    from {
      opacity: 0.3;
      transform: scale(1.3);
    }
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
