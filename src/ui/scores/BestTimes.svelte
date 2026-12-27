<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Best times (docs/design.md, "Screens", 11-best-times), at /scores: the puzzles solved and how many
  without hints; per level the solves, the average and the best time with its hints, or Try it;
  the recent games. Before anything is solved: the same screen with nothing yet, and a
  line in place of the recent games. Reset (T-0033): once anything is recorded, a button
  under the recent games asks in a dialog, then clears the scores (the levels, the recent games and
  the day streak); the game in progress stays.
-->
<script lang="ts">
  import { LEVELS, type Level } from "../../engine";
  import { dayBefore, today } from "../../game/scoring";
  import { fill } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Tag from "../components/Tag.svelte";
  import IconButton from "../components/IconButton.svelte";
  import { docs } from "../docs";
  import { locale } from "../locale.svelte";
  import { router } from "../router.svelte";
  import { formatClock } from "../time";

  /** Recent games shown; the scores keep 20. */
  const RECENT_SHOWN = 8;

  const m = $derived(locale.m);
  let scores = $state.raw(docs.scores.read());
  const levels = Object.keys(LEVELS) as Level[];
  const isLevel = (value: string): value is Level => Object.hasOwn(LEVELS, value);
  const solved = $derived(Object.values(scores.levels).reduce((n, l) => n + l.solved, 0));
  const clean = $derived(Object.values(scores.levels).reduce((n, l) => n + l.clean, 0));
  const recent = $derived(scores.recent.filter((r) => isLevel(r.level)).slice(0, RECENT_SHOWN));
  /** Anything to reset: a solve, a recent game or a streak. */
  const recorded = $derived(solved > 0 || scores.recent.length > 0 || scores.streak.days > 0);

  let confirm: HTMLDialogElement | undefined = $state();
  let heading: HTMLHeadingElement | undefined = $state();
  let resetDone = $state(false);

  /** Clear the scores; the reset button goes with them, so focus goes to the heading. */
  function reset(): void {
    docs.scores.remove();
    scores = docs.scores.read();
    confirm?.close();
    resetDone = true;
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }
  const now = today();

  function dayName(day: string): string {
    if (day === now) return m["day.today"];
    if (day === dayBefore(now)) return m["day.yesterday"];
    const [y = 0, mo = 1, d = 1] = day.split("-").map(Number);
    return new Intl.DateTimeFormat(locale.language, { month: "short", day: "numeric" }).format(new Date(y, mo - 1, d));
  }

  const hintCount = (hints: number): string => fill(hints === 1 ? m["count.hint"] : m["count.hints"], { count: hints });
</script>

<main>
  <div class="bar">
    <IconButton
      icon="back"
      label={m["nav.back"]}
      onclick={() => {
        router.back();
      }}
    />
    <h1 bind:this={heading}>{m["action.bestTimes"]}</h1>
  </div>

  <div class="totals">
    <p class="total"><span class="number">{solved}</span><span class="label">{m["scores.solved"]}</span></p>
    <p class="total"><span class="number cyan">{clean}</span><span class="label">{m["scores.clean"]}</span></p>
  </div>

  <ul class="levels">
    {#each levels as level, i (level)}
      {const score = $derived(scores.levels[level])}
      <li>
        <span class="tile" aria-hidden="true">{i + 1}</span>
        <span class="text">
          <span class="name">{m[`level.${level}`]}</span>
          <span class="line">
            {#if score && score.solved > 0}
              {fill(m["scores.levelLine"], {
                solved: score.solved,
                average: formatClock(score.totalTime / score.solved),
              })}
            {:else}
              {m["best.none"]}
            {/if}
          </span>
        </span>
        {#if score?.best}
          <span class="best">
            <span class="time">{formatClock(score.best.time)}</span>
            {#if score.best.hints === 0}
              <Tag label={m["tag.noHints"]} />
            {:else}
              <span class="hints">{hintCount(score.best.hints)}</span>
            {/if}
          </span>
        {:else}
          <a class="try" href="/play?level={level}">{m["scores.try"]}</a>
        {/if}
      </li>
    {/each}
  </ul>

  <section aria-labelledby="recent-title">
    <h2 id="recent-title">{m["scores.recent"]}</h2>
    {#if recent.length}
      <ul class="recent">
        {#each recent as game, i (i)}
          <li>
            <span class="recent-level">{isLevel(game.level) ? m[`level.${game.level}`] : game.level}</span>
            <span class="recent-day">{dayName(game.day)}</span>
            {#if game.best}
              <span class="new-best">{m["scores.newBest"]}</span>
            {:else if game.hints === 0}
              <Tag label={m["tag.noHints"]} />
            {:else}
              <span class="hints">{hintCount(game.hints)}</span>
            {/if}
            <span class="recent-time">{formatClock(game.time)}</span>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="empty">{m["scores.none"]}</p>
    {/if}
  </section>

  {#if recorded}
    <button
      class="reset"
      type="button"
      onclick={() => {
        confirm?.showModal();
      }}
    >
      {m["scores.reset"]}
    </button>
  {/if}
  <p class="sr" role="status">{resetDone ? m["scores.resetDone"] : ""}</p>

  <p class="footer">{m["scores.footer"]}</p>

  <dialog bind:this={confirm} aria-labelledby="reset-title" aria-describedby="reset-text">
    <h2 id="reset-title">{m["scores.resetTitle"]}</h2>
    <p id="reset-text">{m["scores.resetText"]}</p>
    <div class="choices">
      <Button
        onclick={() => {
          confirm?.close();
        }}
      >
        {m["scores.resetCancel"]}
      </Button>
      <button class="confirm" type="button" onclick={reset}>{m["scores.resetConfirm"]}</button>
    </div>
  </dialog>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-width: 440px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(28px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom));
  }

  .bar {
    display: flex;
    gap: 14px;
    align-items: center;
  }

  h1 {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .totals {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .total {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 14px 14px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  .number {
    font-size: 32px;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .number.cyan {
    color: var(--cyan);
  }

  .label {
    color: var(--muted);
    font-size: 13px;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .levels {
    margin: 0;
    padding: 0;
    background: var(--panel);
    border: 1px solid var(--line-soft);
    list-style: none;
  }

  .levels li {
    display: flex;
    gap: 12px;
    align-items: center;
    min-height: 58px;
    padding: 9px 14px;
  }

  .levels li + li {
    border-top: 1px solid var(--line-soft);
  }

  .tile {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 38px;
    height: 38px;
    border: 1.5px solid var(--cyan);
    color: var(--cyan);
    font-size: 20px;
    font-weight: 700;
  }

  .text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .name {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .line {
    color: var(--muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .best {
    display: flex;
    flex-direction: column;
    gap: 5px;
    align-items: flex-end;
  }

  .time {
    font-size: 22px;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .hints {
    color: var(--muted);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
    white-space: nowrap;
  }

  .try {
    display: flex;
    align-items: center;
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid var(--cyan);
    color: var(--cyan);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-decoration: none;
    text-transform: uppercase;
  }

  @media (hover: hover) {
    .try:hover {
      color: var(--text);
    }
  }

  h2 {
    margin: 0 0 10px;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .recent {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .recent li {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .recent-level {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .recent-day {
    color: var(--muted);
    font-size: 13px;
  }

  .new-best {
    color: var(--amber);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .recent-time {
    margin-left: auto;
    font-size: 17px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .empty {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }

  /* A quiet text button: resetting is rare, and asks first. */
  .reset {
    align-self: center;
    min-height: 44px;
    padding: 0 12px;
    background: none;
    border: 0;
    color: var(--muted);
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-decoration: underline;
    text-underline-offset: 3px;
    text-transform: uppercase;
    cursor: pointer;
  }

  @media (hover: hover) {
    .reset:hover {
      color: var(--text);
    }
  }

  dialog {
    max-width: min(360px, calc(100vw - 48px));
    padding: 20px;
    background: var(--panel);
    border: 1px solid var(--paint-red);
    box-shadow: 0 0 18px rgba(255, 90, 90, 0.3);
    color: var(--text);
  }

  dialog::backdrop {
    background: rgba(5, 8, 11, 0.8);
  }

  dialog h2 {
    margin: 0 0 10px;
    color: var(--paint-red);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  dialog p {
    margin: 0 0 18px;
    font-size: 15px;
    line-height: 1.45;
  }

  .choices {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  /* The secondary button's shape, in the red of a wrong digit. */
  .confirm {
    min-height: 52px;
    padding: 0 12px;
    background: var(--panel);
    border: 1px solid var(--paint-red);
    color: var(--paint-red);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
    cursor: pointer;
  }

  @media (hover: hover) {
    .confirm:hover {
      background: rgba(255, 90, 90, 0.12);
    }
  }

  .confirm:active {
    background: rgba(255, 90, 90, 0.2);
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .footer {
    margin: auto 0 0;
    color: var(--muted);
    font-size: 13px;
  }
</style>
