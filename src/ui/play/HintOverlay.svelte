<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  A hint's step drawn on the board (hintDrawing.ts; docs/design.md, "The board"), in two layers.
  Under the cells (`under`): dashed outlines for the units it reasons in, solid lines for strong
  links (one of the two is the digit), dashed ones for weak links (they see each other), dotted red
  lines from a removed candidate to what removes it, and dotted beams; digits and notes stay
  readable on top. Over the cells: rings for the candidates it reads, a red cross for each it
  removes, and the digit it places. Lines between cells that aren't neighbours bend, links to one
  side and the red lines to the other, so lines along one row don't lie on each other. Positions are
  measured from the cells and their notes, so it fits every layout.
-->
<script lang="ts">
  import type { Shape, Spot } from "./hintDrawing";

  interface Props {
    shapes: readonly Shape[];
    /** The board's cells, by index. */
    cells: readonly (HTMLElement | undefined)[];
    /** Which layer: under the cells' contents, or over them. */
    layer: "under" | "over";
  }

  const { shapes, cells, layer }: Props = $props();

  interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
  }
  interface Point {
    x: number;
    y: number;
    r: number;
  }
  let svg: SVGSVGElement | undefined = $state();
  let size = $state({ w: 0, h: 0 });
  /** Each cell's box, and each note's box, measured from the layer's corner. */
  let boxes = $state<Box[]>([]);
  let notes = $state<Box[][]>([]);
  let resized = $state(0);

  $effect(() => {
    const el = svg;
    if (!el) return;
    const observer = new ResizeObserver(() => (resized += 1));
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  });

  /** Reads its arguments, so the effect that calls it runs again when they change. */
  const depend = (...values: readonly unknown[]): number => values.length;

  $effect(() => {
    depend(resized, shapes);
    if (!svg) return;
    const origin = svg.getBoundingClientRect();
    const rel = (r: DOMRect): Box => ({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height });
    size = { w: origin.width, h: origin.height };
    boxes = cells.map((el) => (el ? rel(el.getBoundingClientRect()) : { x: 0, y: 0, w: 0, h: 0 }));
    notes = cells.map((el) => [...(el?.querySelectorAll(".note") ?? [])].map((n) => rel(n.getBoundingClientRect())));
  });

  const cellSize = $derived(boxes[0]?.w ?? 0);

  /** Where a candidate is drawn: its note's centre, or its place in the 3×2 grid of an empty one. */
  function at([cell, digit]: Spot): Point {
    const note = notes[cell]?.[digit - 1];
    if (note && note.w > 0)
      return { x: note.x + note.w / 2, y: note.y + note.h / 2, r: Math.max(Math.min(note.w, note.h) * 0.5, 7) };
    const box = boxes[cell] ?? { x: 0, y: 0, w: 0, h: 0 };
    const col = (digit - 1) % 3;
    const row = Math.floor((digit - 1) / 3);
    return {
      x: box.x + box.w * (0.09 + 0.82 * ((col + 0.5) / 3)),
      y: box.y + box.h * (row === 0 ? 0.36 : 0.64),
      r: Math.max(box.h * 0.12, 7),
    };
  }

  function centre(cell: number): Box & { cx: number; cy: number } {
    const b = boxes[cell] ?? { x: 0, y: 0, w: 0, h: 0 };
    return { ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2 };
  }

  /**
   * The path between two candidates, stopping at their rings. Over more than a cell it bends:
   * `side` 1 bows up (or left, for an upright line), -1 the other way.
   */
  function curve(a: Point, b: Point, side: 1 | -1): string {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // The normal that points up, or left when the line is upright.
    let nx = -dy / len;
    let ny = dx / len;
    if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx > 0)) {
      nx = -nx;
      ny = -ny;
    }
    const bend = len > cellSize * 1.2 ? Math.min(len * 0.18, cellSize * 0.32) * side : 0;
    const cx = (a.x + b.x) / 2 + nx * bend;
    const cy = (a.y + b.y) / 2 + ny * bend;
    const trim = (p: Point, extra: number): { x: number; y: number } => {
      const l = Math.hypot(cx - p.x, cy - p.y) || 1;
      return { x: p.x + ((cx - p.x) / l) * (p.r + extra), y: p.y + ((cy - p.y) / l) * (p.r + extra) };
    };
    const s = trim(a, 0);
    const e = trim(b, 2);
    return `M${String(s.x)} ${String(s.y)}Q${String(cx)} ${String(cy)} ${String(e.x)} ${String(e.y)}`;
  }

  function unitBox(list: readonly number[]): Box {
    const bs = list.map((c) => boxes[c]).filter((b): b is Box => b !== undefined);
    const x = Math.min(...bs.map((b) => b.x));
    const y = Math.min(...bs.map((b) => b.y));
    const inset = 3;
    return {
      x: x + inset,
      y: y + inset,
      w: Math.max(...bs.map((b) => b.x + b.w)) - x - 2 * inset,
      h: Math.max(...bs.map((b) => b.y + b.h)) - y - 2 * inset,
    };
  }

  /** The beam from a digit through the cells it keeps the digit out of, to the farthest. */
  function beam(from: number, list: readonly number[]): { x1: number; y1: number; x2: number; y2: number } {
    const f = centre(from);
    const far = list
      .map((c) => centre(c))
      .reduce((x, y) => (Math.hypot(y.cx - f.cx, y.cy - f.cy) > Math.hypot(x.cx - f.cx, x.cy - f.cy) ? y : x));
    const len = Math.hypot(far.cx - f.cx, far.cy - f.cy) || 1;
    const r = f.h * 0.36;
    return {
      x1: f.cx + ((far.cx - f.cx) / len) * r,
      y1: f.cy + ((far.cy - f.cy) / len) * r,
      x2: far.cx,
      y2: far.cy,
    };
  }
</script>

<svg bind:this={svg} class="layer {layer}" width={size.w} height={size.h} aria-hidden="true">
  {#if boxes.length && layer === "under"}
    <defs>
      <marker id="hint-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 0L10 5L0 10z" class="arrow" />
      </marker>
    </defs>
    {#each shapes as shape, i (i)}
      {#if shape.kind === "unit"}
        {const b = $derived(unitBox(shape.cells))}
        <rect class={["unit", { faint: shape.faint }]} x={b.x} y={b.y} width={b.w} height={b.h} />
      {:else if shape.kind === "beam"}
        {const l = $derived(beam(shape.from, shape.cells))}
        <line class="beam" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
      {/if}
    {/each}
    {#each shapes as shape, i (i)}
      {#if shape.kind === "elim"}
        {#each shape.by as end, j (j)}
          <path class="by" d={curve(at(shape.spot), at(end), -1)} />
        {/each}
      {/if}
    {/each}
    {#each shapes as shape, i (i)}
      {#if shape.kind === "link"}
        <path
          class={["link", { weak: !shape.strong }]}
          d={curve(at(shape.from), at(shape.to), 1)}
          marker-end={shape.arrow ? "url(#hint-arrow)" : undefined}
        />
      {/if}
    {/each}
  {:else if boxes.length}
    {#each shapes as shape, i (i)}
      {#if shape.kind === "beam"}
        {#each shape.cells as cell (cell)}
          {const b = $derived(boxes[cell])}
          {#if b}<rect class="veil" x={b.x} y={b.y} width={b.w} height={b.h} />{/if}
        {/each}
      {/if}
    {/each}
    {#each shapes as shape, i (i)}
      {#if shape.kind === "ring" || shape.kind === "cellRing"}
        {const p = $derived(
          shape.kind === "ring"
            ? at(shape.spot)
            : { x: centre(shape.cell).cx, y: centre(shape.cell).cy, r: centre(shape.cell).h * 0.36 },
        )}
        <circle class="ring" cx={p.x} cy={p.y} r={p.r} />
      {:else if shape.kind === "elim" || shape.kind === "done"}
        {const p = $derived(at(shape.spot))}
        {const k = $derived(p.r * (shape.kind === "elim" ? 0.75 : 0.5))}
        <path class={shape.kind} d="M{p.x - k} {p.y - k}L{p.x + k} {p.y + k}M{p.x + k} {p.y - k}L{p.x - k} {p.y + k}" />
      {:else if shape.kind === "place"}
        {const c = $derived(centre(shape.spot[0]))}
        <rect class="cover" x={c.x + 3} y={c.y + 3} width={c.w - 6} height={c.h - 6} />
        <rect class="target" x={c.x + 3} y={c.y + 3} width={c.w - 6} height={c.h - 6} />
        <text class="ghost" x={c.cx} y={c.cy} font-size={c.h * 0.5}>{shape.spot[1]}</text>
      {/if}
    {/each}
  {/if}
</svg>

<style>
  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  .unit {
    fill: none;
    stroke: var(--amber);
    stroke-dasharray: 7 5;
    stroke-width: 2;
  }

  .unit.faint {
    stroke-width: 1.5;
    opacity: 0.5;
  }

  .ring {
    fill: rgba(255, 178, 62, 0.12);
    stroke: var(--amber);
    stroke-width: 2;
  }

  .link {
    fill: none;
    stroke: var(--amber);
    stroke-linecap: round;
    stroke-width: 2.5;
  }

  .link.weak {
    stroke-dasharray: 5 5;
    stroke-width: 2;
  }

  .arrow {
    fill: var(--amber);
  }

  .by {
    fill: none;
    stroke: var(--paint-red);
    stroke-dasharray: 1 4;
    stroke-linecap: round;
    stroke-width: 2;
    opacity: 0.85;
  }

  .veil {
    fill: rgba(10, 15, 20, 0.6);
  }

  .beam {
    stroke: var(--amber);
    stroke-dasharray: 1 6;
    stroke-linecap: round;
    stroke-width: 3;
  }

  .elim {
    stroke: var(--paint-red);
    stroke-linecap: round;
    stroke-width: 2.5;
  }

  .done {
    stroke: var(--muted);
    stroke-linecap: round;
    stroke-width: 1.5;
    opacity: 0.6;
  }

  /* Over the cell's notes, so the digit to place reads alone. */
  .cover {
    fill: var(--panel);
  }

  .target {
    fill: rgba(255, 178, 62, 0.14);
    stroke: var(--amber);
    stroke-width: 2;
  }

  .ghost {
    fill: var(--amber);
    font-family: var(--font);
    font-weight: 600;
    opacity: 0.7;
    text-anchor: middle;
    dominant-baseline: central;
  }
</style>
