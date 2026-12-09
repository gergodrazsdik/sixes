<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The play screen (docs/design.md, "Screens", 04-play): home, level sign, clock and pause; progress;
  the board; the digit keys; the tools; one footer line. The puzzle comes from the engine worker for
  ?level=…&seed=… (the share-link form; the router and the version check are T-0021), or a random
  seed. Keyboard play covers the whole screen, as in the proof of concept.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { LEVELS, isSeed, type Level } from "../../engine";
  import { Play } from "../../game/play.svelte";
  import { progress } from "../../game/position";
  import { fill } from "../../i18n/messages";
  import { createEngineClient } from "../../worker/client";
  import Clock from "../components/Clock.svelte";
  import IconButton from "../components/IconButton.svelte";
  import LevelSign from "../components/LevelSign.svelte";
  import Progress from "../components/Progress.svelte";
  import { useCatalogue } from "../locale";
  import Board from "./Board.svelte";
  import DigitKeys from "./DigitKeys.svelte";
  import Tools from "./Tools.svelte";

  const m = useCatalogue();

  const params = new URLSearchParams(location.search);
  const isLevel = (value: string | null): value is Level => value !== null && Object.hasOwn(LEVELS, value);
  const requested = params.get("level");
  const level: Level = isLevel(requested) ? requested : "easy";
  const askedSeed = Number(params.get("seed"));
  const seed =
    params.has("seed") && isSeed(askedSeed) ? askedSeed : (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0);

  let play = $state<Play | null>(null);
  let attempts = $state(0);
  let elapsed = $state(0);
  const counts = $derived(play ? progress(play.position) : { filled: 0, total: 0 });

  onMount(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    // A simple clock for now: the game's clock, with pause and saving, is T-0020.
    void createEngineClient()
      .generate(level, seed, (n) => (attempts = n))
      .then((puzzle) => {
        play = new Play(puzzle);
        const start = performance.now();
        timer = setInterval(() => (elapsed = Math.floor((performance.now() - start) / 1000)), 1000);
      });
    return () => {
      clearInterval(timer);
    };
  });

  const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };

  /** The proof of concept's keys: 1–6, Delete/Backspace/0, arrows, N, Z or U, Ctrl+Z, Esc. */
  function onkeydown(event: KeyboardEvent): void {
    if (!play || event.altKey || event.metaKey) return;
    const key = event.key;
    if (event.ctrlKey) {
      if (key.toLowerCase() !== "z") return;
      play.undo();
    } else if (key >= "1" && key <= "6") play.press(Number(key));
    else if (key === "Backspace" || key === "Delete" || key === "0") play.erase();
    else if (key in ARROWS) {
      const [rows, cols] = ARROWS[key] ?? [0, 0];
      play.move(rows, cols);
    } else if (key === "n" || key === "N") play.toggleNotes();
    else if (key === "z" || key === "Z" || key === "u" || key === "U") play.undo();
    else if (key === "Escape") play.clear();
    else return;
    event.preventDefault();
  }

  /** A click on the page itself, not on a control or a cell, drops the selection. */
  function onclick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.closest("button, a, [role=gridcell]")) return;
    play?.clear();
  }
</script>

<svelte:window {onkeydown} {onclick} />

<main>
  <div class="bar">
    <IconButton icon="back" label={m["nav.home"]} href="/" />
    <LevelSign label={m[`level.${level}`]} />
    <Clock seconds={elapsed} label={m["clock.label"]} />
    <IconButton icon="pause" label={m["nav.pause"]} stroke={2.6} disabled />
  </div>
  <Progress value={counts.filled} total={counts.total} label={m["progress.label"]} />

  {#if play}
    <Board {play} {m} />
    <DigitKeys {play} {m} />
    <Tools {play} {m} />
  {:else}
    <!-- Proposed (design.md, "Not drawn yet"): the board's place while the worker makes the puzzle. -->
    <div class="making" role="status">
      <span class="making-title">{m["play.generating"]}</span>
      <span class="making-count">{attempts ? fill(m["play.attempts"], { attempts }) : ""}</span>
    </div>
  {/if}

  <p class="footer">{m["play.footer"]}</p>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-width: 440px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(24px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom));
  }

  .bar {
    display: flex;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
  }

  .making {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1;
    background: var(--panel);
    border: 1.5px solid var(--line-soft);
  }

  .making-title {
    color: var(--cyan);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .making-count {
    min-height: 1.45em;
    color: var(--muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .footer {
    margin: auto 0 0;
    color: var(--muted);
    font-size: 12px;
    letter-spacing: var(--tracking-label);
    line-height: 1.4;
    text-align: center;
    text-transform: uppercase;
  }
</style>
