<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  New game (docs/design.md, "Screens", 03-new-game), a state of the play view: five level cards,
  each with its number tile, the trick it needs and the best time; the chosen card is magenta. The
  primary button starts a puzzle of that level.
-->
<script lang="ts">
  import { LEVELS, type Level } from "../../engine";
  import { fill, type Catalogue } from "../../i18n/messages";
  import type { Scores } from "../../storage";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import IconButton from "../components/IconButton.svelte";
  import Tag from "../components/Tag.svelte";
  import { formatClock } from "../time";

  interface Props {
    m: Catalogue;
    scores: Scores;
    /** The level chosen at first. */
    level: Level;
    onback: () => void;
    onstart: (level: Level) => void;
  }

  const { m, scores, level: first, onback, onstart }: Props = $props();
  const levels = Object.keys(LEVELS) as Level[];
  // svelte-ignore state_referenced_locally
  let chosen = $state<Level>(first);
</script>

<main>
  <div class="bar">
    <IconButton icon="back" label={m["nav.back"]} onclick={onback} />
    <h1>{m["action.newGame"]}</h1>
  </div>
  <p class="intro">{m["newGame.intro"]}</p>

  <div class="levels">
    {#each levels as level, i (level)}
      {const best = $derived(scores.levels[level]?.best ?? null)}
      <button
        class={["level", { chosen: chosen === level }]}
        type="button"
        aria-pressed={chosen === level}
        onclick={() => {
          chosen = level;
        }}
      >
        <span class="tile" aria-hidden="true">{i + 1}</span>
        <span class="text">
          <span class="name">{m[`level.${level}`]}</span>
          <span class="about">{m[`about.${level}`]}</span>
          <span class="best">
            {#if best === null}
              {m["best.none"]}
            {:else if best.hints === 0}
              {fill(m["best.time"], { time: formatClock(best.time) })}
              <Tag label={m["tag.noHints"]} />
            {:else}
              {fill(m["best.time"], { time: formatClock(best.time) })} · {fill(
                best.hints === 1 ? m["count.hint"] : m["count.hints"],
                { count: best.hints },
              )}
            {/if}
          </span>
        </span>
        {#if chosen === level}
          <span class="mark" aria-hidden="true"><Icon name="check" size={20} stroke={3} /></span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="start">
    <Button
      variant="primary"
      onclick={() => {
        onstart(chosen);
      }}
    >
      {fill(m["newGame.start"], { level: m[`levelIn.${chosen}`] })}
    </Button>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 16px;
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

  .intro {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
  }

  .levels {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .level {
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 14px 14px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
    color: var(--text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  @media (hover: hover) {
    .level:hover {
      border-color: var(--cyan);
    }
  }

  .level.chosen {
    background: rgba(255, 61, 154, 0.08);
    border-color: var(--magenta);
  }

  .tile {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border: 1.5px solid var(--cyan);
    color: var(--cyan);
    font-size: 24px;
    font-weight: 700;
  }

  .chosen .tile {
    border-color: var(--magenta);
    color: var(--magenta);
    text-shadow: 0 0 10px rgba(255, 61, 154, 0.7);
    box-shadow:
      0 0 12px rgba(255, 61, 154, 0.4),
      inset 0 0 8px rgba(255, 61, 154, 0.3);
  }

  .text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .name {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .about {
    color: var(--muted);
    font-size: 14px;
  }

  .best {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .mark {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    background: var(--magenta);
    color: var(--ground);
  }

  .start {
    display: flex;
    flex-direction: column;
    margin-top: auto;
    padding-top: 8px;
  }

  /* Phones shorter than the mockup's 844 px: tighter cards, so Start stays on screen. */
  @media (max-height: 860px) {
    main {
      gap: 12px;
      padding-top: max(20px, env(safe-area-inset-top));
    }

    .levels {
      gap: 6px;
    }

    .start {
      padding-top: 0;
    }

    .level {
      padding: 8px 12px;
    }

    .tile {
      width: 40px;
      height: 40px;
      font-size: 21px;
    }

    .about {
      font-size: 13px;
      line-height: 1.35;
    }
  }
</style>
