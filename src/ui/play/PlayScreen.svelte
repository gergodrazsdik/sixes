<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The play screen (docs/design.md, "Screens", 04-play): home, level sign, clock and pause; progress;
  the board; the digit keys; the tools; one footer line. The address is a share link
  (src/game/link.ts): for a puzzle, it resumes the saved game of that puzzle or makes it; for a
  level alone, a new puzzle with a random seed; with nothing, the saved game, or a new easy one. A
  link from another generator version can't be made again, and says so. Once the puzzle is known,
  the address becomes its link. Keyboard play covers the whole screen, as in the proof of concept.
-->
<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { Level } from "../../engine";
  import { Game, savedGame } from "../../game/game.svelte";
  import { isLevel, levelLink, puzzleLink, readLink } from "../../game/link";
  import { progress } from "../../game/position";
  import { fill } from "../../i18n/messages";
  import Clock from "../components/Clock.svelte";
  import IconButton from "../components/IconButton.svelte";
  import LevelSign from "../components/LevelSign.svelte";
  import Progress from "../components/Progress.svelte";
  import Button from "../components/Button.svelte";
  import { engine } from "../engine";
  import { focusView } from "../focus";
  import { docs } from "../docs";
  import { locale } from "../locale.svelte";
  import { prefs } from "../prefs.svelte";
  import { router, type NavState } from "../router.svelte";
  import Board from "./Board.svelte";
  import ColorPopup from "./ColorPopup.svelte";
  import MarksPanel from "./MarksPanel.svelte";
  import NewGame from "./NewGame.svelte";
  import Scan from "./Scan.svelte";
  import { sweepAt } from "./scan";
  import Paused from "./Paused.svelte";
  import Solved from "./Solved.svelte";
  import DigitKeys from "./DigitKeys.svelte";
  import SelectionBar from "./SelectionBar.svelte";
  import Tools from "./Tools.svelte";
  import CopyLink from "./CopyLink.svelte";
  import FillNotes from "./FillNotes.svelte";
  import PastHints from "./PastHints.svelte";
  import { layout } from "./layout.svelte";

  const m = $derived(locale.m);
  const view = $derived(layout.current);
  const language = $derived(locale.language);

  interface Props {
    /** The address's query: what to play. */
    params: URLSearchParams;
    /** The history entry's state: New game is a state of this view. */
    nav: NavState;
  }

  const { params, nav }: Props = $props();
  // The view is made again for every visit (Root.svelte), so the address is read once.
  // svelte-ignore state_referenced_locally
  const asked = readLink(params);
  // svelte-ignore state_referenced_locally
  const askedForNew = nav.newGame === true;
  const wanted = asked.kind === "puzzle" ? asked : undefined;
  const saved = asked.kind === "puzzle" || asked.kind === "none" ? savedGame(docs, wanted) : null;
  /** New game: asked for, or the address names nothing and there's no game to resume. */
  const choosing = asked.kind === "none" && (askedForNew || !saved);
  const resumed = choosing ? null : saved;
  /** A link from another generator version: its puzzle can't be made here. */
  const stale = asked.kind === "other-version";
  const scores = docs.scores.read();
  /** The level New game starts on: the game in progress's, or the last one solved. */
  const lastLevel = scores.recent[0]?.level ?? null;
  const startLevel: Level = saved?.puzzle.level ?? (isLevel(lastLevel) ? lastLevel : "easy");

  let game = $state<Game | null>(null);
  const play = $derived(game?.play ?? null);
  const level: Level = resumed?.puzzle.level ?? (asked.kind === "none" ? "easy" : asked.level);
  let attempts = $state(0);
  /**
   * The generating board, and how far into its scan's sweep it was when the puzzle came. Null once
   * the game has been paused: the board doesn't sweep again as it comes back (F-0019).
   */
  let making: HTMLElement | undefined = $state();
  let sweepFrom = $state<number | null>(0);
  const counts = $derived(play ? progress(play.position) : { filled: 0, total: 0 });

  /** Paused: the clock stops and the grid is hidden. */
  let paused = $state(false);
  /** The Solved screen is up (it waits for the effects of the last digit). */
  let showSolved = $state(false);
  /** The seed of the next puzzle of this level, made in the background once this one is solved. */
  let nextSeed: number | null = null;
  const link = $derived(play ? puzzleLink(play.puzzle.level, play.puzzle.seed, play.puzzle.version) : "/play");

  /** Which screen the view shows; a change moves focus to its heading (focus.ts). */
  const screen = $derived(
    choosing ? "new" : game?.recorded && showSolved ? "solved" : game && paused ? "paused" : "board",
  );
  let shownScreen = untrack(() => screen);
  $effect(() => {
    const now = screen;
    if (now === shownScreen) return;
    shownScreen = now;
    untrack(() => {
      void focusView(m["app.name"], m["app.title"]);
    });
  });

  /** Solved shows once the last digit's outlines and firework have played. */
  const SOLVED_DELAY_MS = 2400;

  let stopWatching: (() => void) | undefined;
  let gone = false;

  function begin(next: Game): void {
    if (gone) return;
    stopWatching?.();
    game = next;
    stopWatching = next.watch();
    const { puzzle } = next.play;
    router.amend(puzzleLink(puzzle.level, puzzle.seed, puzzle.version));
    if (!next.play.solved && document.visibilityState === "visible") next.clock.start();
  }

  function pause(): void {
    if (!game || game.play.solved) return;
    paused = true;
    sweepFrom = null;
    game.clock.stop();
    game.save();
  }

  function resume(): void {
    paused = false;
    if (game && !game.play.solved && document.visibilityState === "visible") game.clock.start();
  }

  /** Start over: the same puzzle from its clues, with the clock and the hints at nothing. */
  function restart(): void {
    if (!game) return;
    const { puzzle } = game.play;
    game.clock.stop();
    game.forget();
    sweepFrom = 0;
    paused = false;
    begin(new Game(puzzle, docs));
  }

  /** Show solution: the game ends without a score. */
  function reveal(): void {
    game?.reveal();
    paused = false;
  }

  /** A new puzzle of a level: the prefetched one for this level, else a random seed. */
  function nextPuzzle(): void {
    router.go(nextSeed === null ? levelLink(level) : puzzleLink(level, nextSeed), { replace: true });
  }

  /** The desktop top bar's New game: a new entry, so back returns to this game. */
  function newGame(): void {
    router.go("/play", { state: { newGame: true } });
  }

  function chooseLevel(): void {
    router.go("/play", { replace: true, state: { newGame: true } });
  }

  // Once solved: make the next puzzle in the background, and show Solved after the effects.
  $effect(() => {
    if (!game?.recorded) return;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    nextSeed = seed;
    engine().prefetch(level, seed);
    const timer = setTimeout(
      () => {
        showSolved = true;
      },
      prefs.still ? 600 : SOLVED_DELAY_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  });

  onMount(() => {
    if (resumed) begin(new Game(resumed.puzzle, docs, resumed));
    else if (!stale && !choosing) {
      const seed = wanted?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
      void engine()
        .generate(level, seed, (n) => (attempts = n))
        .then((puzzle) => {
          // The board finishes the sweep the generating board was in.
          sweepFrom = sweepAt(making);
          begin(new Game(puzzle, docs));
        });
    }
    return () => {
      gone = true;
      game?.clock.stop();
      game?.save();
      stopWatching?.();
    };
  });

  /** The clock stops while the page is hidden, and the game is saved. */
  function onvisibilitychange(): void {
    if (!game) return;
    if (document.visibilityState === "hidden") {
      game.clock.stop();
      game.save();
    } else if (!game.play.solved && !paused) game.clock.start();
  }

  const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };

  /** The time on the clock: what the puzzle has taken, plus a minute per hint. */
  const shown = $derived(game?.shown ?? 0);

  function hint(): void {
    void play?.hint((grid) => engine().hint(grid));
  }

  /** Show a past hint again, free (T-0043). */
  function pastHint(index: number): void {
    void play?.showPastHint(index, (grid) => engine().hint(grid));
  }

  /**
   * The proof of concept's keys, and design.md's: 1–6, Delete/Backspace/0, arrows (Shift adds
   * cells), N, Z or U, Ctrl+Z, H for Hint, C for Check, F for Fill notes, P to pin the selected cell, Esc.
   */
  function onkeydown(event: KeyboardEvent): void {
    if (!play || paused || showSolved || event.altKey || event.metaKey) return;
    const key = event.key;
    if (event.ctrlKey) {
      if (key.toLowerCase() !== "z") return;
      play.undo();
    } else if (key >= "1" && key <= "6") play.press(Number(key));
    else if (key === "Backspace" || key === "Delete" || key === "0") play.erase();
    else if (key in ARROWS) {
      const [rows, cols] = ARROWS[key] ?? [0, 0];
      play.move(rows, cols, event.shiftKey);
    } else if (key === "n" || key === "N") play.toggleNotes();
    else if (key === "z" || key === "Z" || key === "u" || key === "U") play.undo();
    else if (key === "h" || key === "H") hint();
    else if (key === "c" || key === "C") play.check();
    else if (key === "f" || key === "F") play.fillNotes();
    else if (key === "p" || key === "P") {
      if (play.selected !== null) play.togglePin(play.selected);
    } else if (key === "Escape") play.escape();
    else return;
    event.preventDefault();
  }

  /** A click on the page itself, not on a control or a cell, drops the selection. */
  function onclick(event: MouseEvent): void {
    // The path, not the target's parents: a picked swatch's tick is already off the page by now.
    if (event.composedPath().some((el) => el instanceof Element && el.matches("button, a, [role=gridcell]"))) return;
    play?.clear();
  }
</script>

<svelte:window {onkeydown} {onclick} onpagehide={() => game?.save()} />
<svelte:document {onvisibilitychange} />

{#if choosing}
  <NewGame
    {m}
    {scores}
    level={startLevel}
    onback={() => {
      router.back();
    }}
    onstart={(chosen) => {
      router.go(`/play?level=${chosen}`, { replace: true });
    }}
  />
{:else if game?.recorded && showSolved}
  <Solved
    {m}
    {language}
    puzzle={game.play.puzzle}
    recorded={game.recorded}
    elapsed={game.clock.seconds}
    hints={game.play.hints}
    fills={game.play.fills}
    {link}
    onnext={nextPuzzle}
    onlevels={chooseLevel}
  />
{:else if game && paused}
  <Paused
    {m}
    {level}
    seconds={shown}
    filled={counts.filled}
    total={counts.total}
    hints={game.play.hints + game.play.fills}
    {link}
    onresume={resume}
    onrestart={restart}
    onreveal={reveal}
  />
{:else}
  <main class="play {view}">
    <!-- The level sign says it to the eye; the heading says it to a screen reader, and takes focus. -->
    <h1 class="visually-hidden">{fill(m["play.title"], { level: m[`level.${level}`] })}</h1>
    {#if view === "wide"}
      <!-- Desktop (mockup 16): the wordmark, the level, the clock and pause; then Copy link, Best times and New game. -->
      <div class="bar wide-bar">
        <div class="bar-group">
          <a class="wordmark" href="/">{m["app.name"]}</a>
          <LevelSign label={m[`level.${level}`]} />
          <Clock seconds={shown} label={m["clock.label"]} />
          <IconButton
            icon="pause"
            label={m["nav.pause"]}
            stroke={2.6}
            disabled={!game || game.play.solved}
            onclick={pause}
          />
        </div>
        <div class="bar-group">
          {#if play}<CopyLink {m} href={link} small />{/if}
          <Button href="/scores" small>{m["action.bestTimes"]}</Button>
          <Button variant="primary" small onclick={newGame}>{m["action.newGame"]}</Button>
        </div>
      </div>
    {:else}
      <div class="bar">
        <IconButton icon="back" label={m["nav.home"]} href="/" />
        <LevelSign label={m[`level.${level}`]} />
        <Clock seconds={shown} label={m["clock.label"]} />
        <IconButton
          icon="pause"
          label={m["nav.pause"]}
          stroke={2.6}
          disabled={!game || game.play.solved}
          onclick={pause}
        />
      </div>
    {/if}
    <div class="progress">
      <Progress
        value={counts.filled}
        total={counts.total}
        label={m["progress.label"]}
        text={view === "wide" ? fill(m["progress.filled"], counts) : undefined}
      />
    </div>

    <div class="board-place">
      {#if play}
        <Board {play} {m} {sweepFrom} />
      {:else if stale}
        <!-- A link from another generator version, in the board's place. -->
        <section class="stale" aria-labelledby="stale-title">
          <h2 id="stale-title">{m["link.staleTitle"]}</h2>
          <p>{m["link.staleText"]}</p>
          <Button variant="primary" href="/play?level={level}">
            {fill(m["link.newPuzzle"], { level: m[`levelIn.${level}`] })}
          </Button>
        </section>
      {:else}
        <!-- The board's place while the worker makes the puzzle (design.md, "Generating a puzzle"). -->
        <div bind:this={making} class="making" role="status">
          <Scan />
          <span class="making-text">
            <span class="making-title">{m["play.generating"]}</span>
            <span class="making-count">{attempts ? fill(m["play.attempts"], { attempts }) : ""}</span>
          </span>
        </div>
      {/if}
    </div>

    {#if play}
      <!-- The colour popup lies over the keys, so nothing below them moves. -->
      <div class="keypad">
        <div class="key-row" inert={play.colorOpen}><DigitKeys {play} {m} block={view !== "column"} /></div>
        {#if play.colorOpen}<ColorPopup {play} {m} block={view !== "column"} />{/if}
      </div>
      <div class="tools">
        <Tools {play} {m} onhint={hint} form={view === "wide" ? "list" : view === "side" ? "block" : "row"} />
      </div>
    {/if}

    <div class="foot">
      {#if stale}
        <!-- The stale link's panel says it all. -->
      {:else if game?.revealed}
        <!-- After Show solution, the board shows it and this panel ends the game. -->
        <section class="revealed" role="status" aria-labelledby="revealed-title">
          <h2 id="revealed-title">{m["revealed.title"]}</h2>
          <p>{m["revealed.text"]}</p>
          <Button variant="primary" onclick={chooseLevel}>{m["action.newGame"]}</Button>
        </section>
      {:else if play && (play.marks || play.solved)}
        <MarksPanel {play} {m} {language} seconds={shown} onpast={pastHint} />
      {:else if play?.several}
        <SelectionBar {play} {m} />
      {:else}
        <!-- Fill notes (T-0041) sits apart from the tools, in the footer's place, above its line. -->
        {#if play}
          <div class="helps">
            <FillNotes {play} {m} wide={view === "wide"} />
            {#if play.hintsAt.length}
              <PastHints
                {m}
                count={play.hintsAt.length}
                wide={view === "wide"}
                onclick={() => {
                  pastHint(play.hintsAt.length - 1);
                }}
              />
            {/if}
          </div>
        {/if}
        {#if play?.colorOpen && play.selected === null}
          <p class="footer">{m["colors.selectFirst"]}</p>
        {:else if view !== "wide"}
          <p class="footer">{m["play.footer"]}</p>
        {/if}
      {/if}
      {#if view === "wide" && !stale}
        <p class="shortcuts">{m["play.shortcuts"]}</p>
      {/if}
    </div>
  </main>
{/if}

<style>
  /*
   * Three layouts (layout.svelte.ts). Column: one column, the board at full width up to 560 px.
   * Side: the board at the left at full height, the bar, the keys and the tools (3×2 each, side by
   * side) and the footer at the right (mockups 14, 15). Wide: the bar across, the board at the left
   * up to 620 px, a panel at the right (mockup 16).
   */
  main {
    display: grid;
    grid-template-areas: "bar" "progress" "board" "keys" "tools" "foot";
    grid-template-rows: auto auto auto auto auto 1fr;
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    max-width: 600px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(24px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom));
  }

  /* The smallest phones (F-0012): less margin, so the keys and tools stay 44 px wide at 320 px. */
  @media (max-width: 359px) {
    main {
      padding-right: 16px;
      padding-left: 16px;
    }
  }

  /* Phones shorter than the mockup's 844 px: tighter, so a hint fits without scrolling. */
  @media (max-height: 820px) {
    main {
      gap: 12px;
      padding-top: max(16px, env(safe-area-inset-top));
    }
  }

  main.side {
    grid-template-areas:
      "board bar bar"
      "board progress progress"
      "board keys tools"
      "board foot foot";
    /* As in mockup 14: the bar at the top, the footer at the bottom. */
    grid-template-rows: auto auto auto 1fr;
    /* The board as tall as the screen, leaving the panel room for its keys. */
    grid-template-columns: min(560px, 100dvh - 24px, 100% - 314px) minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px 14px;
    align-content: center;
    max-width: 1024px;
    padding: max(12px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right))
      max(12px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
  }

  main.wide {
    grid-template-areas:
      "bar bar"
      "board progress"
      "board keys"
      "board tools"
      "board foot";
    grid-template-rows: auto auto auto auto 1fr;
    /* Up to 620 px, and short enough for the bar above it. */
    grid-template-columns: min(620px, 100dvh - 136px, 100% - 360px) minmax(320px, 440px);
    gap: 20px 40px;
    max-width: 1184px;
    padding: 24px 32px 32px;
  }

  .bar {
    display: flex;
    grid-area: bar;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
  }

  .wide-bar {
    flex-wrap: wrap;
    gap: 16px;
    margin-bottom: 8px;
  }

  .bar-group {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .bar-group:first-child {
    gap: 20px;
  }

  /* The SIXES sign, smaller, as the way home (mockup 16). */
  .wordmark {
    color: var(--magenta);
    font-size: 32px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.14em;
    text-decoration: none;
    text-shadow:
      0 0 12px rgba(255, 61, 154, 0.85),
      0 0 38px rgba(255, 61, 154, 0.45);
    text-transform: uppercase;
  }

  .progress {
    grid-area: progress;
  }

  .side .progress {
    padding: 14px 0;
  }

  .board-place {
    grid-area: board;
    min-width: 0;
  }

  /* A hint makes the panel taller than the screen: the page scrolls, and the board stays in view. */
  .side .board-place {
    position: sticky;
    top: max(12px, env(safe-area-inset-top));
    align-self: start;
    margin-right: 8px;
  }

  .wide .board-place {
    align-self: start;
  }

  .keypad {
    position: relative;
    grid-area: keys;
  }

  .tools {
    grid-area: tools;
  }

  .foot {
    display: flex;
    flex-direction: column;
    grid-area: foot;
    gap: 14px;
    justify-content: flex-end;
  }

  .wide .foot {
    justify-content: flex-start;
  }

  /* Fill notes, and Past hints once there are any, side by side. */
  .helps {
    display: flex;
    gap: 8px;
  }

  .shortcuts {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
    line-height: 1.5;
  }

  /* The empty board's lines, faint: thin cell lines, then the 2×3 boxes. */
  .making {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    aspect-ratio: 1;
    background-color: var(--panel);
    background-image:
      linear-gradient(to right, var(--line-soft) 1.5px, transparent 1.5px),
      linear-gradient(to bottom, var(--line-soft) 1.5px, transparent 1.5px),
      linear-gradient(to right, rgba(56, 225, 255, 0.08) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(56, 225, 255, 0.08) 1px, transparent 1px);
    background-position: -0.75px -0.75px;
    background-size:
      50% 100%,
      100% calc(100% / 3),
      calc(100% / 6) 100%,
      100% calc(100% / 6);
    border: 1.5px solid var(--line-soft);
  }

  /* The text sits on its own plate, above the lines and the scan. */
  .making-text {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    padding: 14px 20px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  /* A neon tube: it flickers on once, then its glow breathes. */
  .making-title {
    color: var(--cyan);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-shadow: 0 0 10px rgba(56, 225, 255, 0.6);
    text-transform: uppercase;
    animation:
      ignite 0.9s steps(1, end) both,
      breathe 2.4s ease-in-out 0.9s infinite;
  }

  @keyframes ignite {
    0%,
    22%,
    48% {
      opacity: 0.25;
      text-shadow: none;
    }

    12%,
    34%,
    60%,
    100% {
      opacity: 1;
      text-shadow: 0 0 10px rgba(56, 225, 255, 0.6);
    }
  }

  @keyframes breathe {
    50% {
      text-shadow: 0 0 16px rgba(56, 225, 255, 0.9);
    }
  }

  .making-count {
    min-height: 1.45em;
    color: var(--muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .stale {
    display: flex;
    flex-direction: column;
    gap: 14px;
    justify-content: center;
    aspect-ratio: 1;
    padding: 24px;
    background: var(--panel);
    border: 1.5px solid var(--line-soft);
  }

  .stale h2 {
    margin: 0;
    color: var(--cyan);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-shadow: 0 0 10px rgba(56, 225, 255, 0.6);
    text-transform: uppercase;
  }

  .stale p {
    margin: 0 0 6px;
    color: var(--text);
    font-size: 15px;
    line-height: 1.45;
  }

  .revealed {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px 16px;
    background: var(--panel);
    border: 1px solid var(--cyan);
    box-shadow: 0 0 16px rgba(56, 225, 255, 0.2);
  }

  .revealed h2 {
    margin: 0;
    color: var(--cyan);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .revealed p {
    margin: 0 0 6px;
    font-size: 14px;
  }

  .footer {
    margin: 0;
    color: var(--muted);
    font-size: 12px;
    letter-spacing: var(--tracking-label);
    line-height: 1.4;
    text-align: center;
    text-transform: uppercase;
  }
</style>
