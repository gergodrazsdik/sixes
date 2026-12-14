<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The panel in the footer's place (docs/design.md, "Keys and tools"; mockup 06): a hint, what Check
  found, or that the puzzle is solved. The hint panel is the design's: amber line and glow, "Hint ·
  technique", the penalty tag, the explanation. Check and Solved take its shape, in cyan
  (red for wrong digits); the Solved screen replaces the last one (T-0023). It's a live region, so
  a screen reader reads what appears.
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import { HINT_PENALTY_S } from "../../game/scoring";
  import { describeStep, techName } from "../../i18n/hints";
  import { fill, type Catalogue, type Language } from "../../i18n/messages";
  import { formatClock } from "../time";
  import HintKey from "./HintKey.svelte";
  import { drawStep, keyItems } from "./hintDrawing";

  interface Props {
    play: Play;
    m: Catalogue;
    language: Language;
    /** The time the puzzle took, for Solved. */
    seconds: number;
  }

  const { play, m, language, seconds }: Props = $props();

  const capital = (text: string): string => text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
</script>

<section class="panel" role="status">
  {#if play.marks?.kind === "hint"}
    {@const steps = play.marks.steps}
    {@const hardest = steps.reduce((a, b) => (b.tier > a.tier ? b : a))}
    {@const last = steps.at(-1)}
    {@const shown = steps[play.hintStep] ?? hardest}
    {@const key = keyItems(drawStep(steps, play.hintStep, play.marks.position)).filter(
      (item) => item !== "unit" && item !== "place",
    )}
    <div class="panel-amber">
      <div class="head">
        <h2>{fill(m["panel.hint"], { tech: techName(hardest.tech, language) })}</h2>
        <span class="tag" title={m["panel.penalty"]}>+{formatClock(HINT_PENALTY_S)}</span>
      </div>
      {#if steps.length > 1}
        <!-- One step at a time: the board draws the one picked here. -->
        <div class="stepper">
          <div class="steps" role="group" aria-label={m["panel.steps"]}>
            {#each steps as step, i (i)}
              <button
                type="button"
                class="step"
                class:done={i < play.hintStep}
                aria-pressed={i === play.hintStep}
                aria-label={fill(m["panel.step"], { n: i + 1, tech: techName(step.tech, language) })}
                onclick={() => {
                  play.showHintStep(i);
                }}
              >
                {i + 1}
              </button>
            {/each}
          </div>
          <button
            type="button"
            class="next"
            disabled={play.hintStep >= steps.length - 1}
            onclick={() => {
              play.showHintStep(play.hintStep + 1);
            }}
          >
            {m["panel.nextStep"]}
          </button>
        </div>
        <p><b>{capital(techName(shown.tech, language))}.</b> {describeStep(shown, language)}</p>
      {:else}
        <p>{describeStep(shown, language)}</p>
      {/if}
      {#if key.length}<HintKey {m} items={key} />{/if}
      {#if shown === last && "place" in shown}
        <p class="quiet">{m["panel.yours"]}</p>
      {/if}
    </div>
  {:else if play.marks?.kind === "check"}
    {@const { wrong, left, fromHint } = play.marks}
    <div class="panel-cyan" class:bad={wrong.length > 0}>
      <div class="head"><h2>{m["check.title"]}</h2></div>
      {#if wrong.length}
        <p>{wrong.length === 1 ? m["check.wrongOne"] : fill(m["check.wrongMany"], { count: wrong.length })}</p>
        {#if fromHint}<p class="quiet">{m["check.fromHint"]}</p>{/if}
      {:else}
        <p>{left === 1 ? m["check.rightOne"] : fill(m["check.rightMany"], { left })}</p>
      {/if}
    </div>
  {:else if play.solved}
    <div class="panel-cyan">
      <div class="head"><h2>{m["solved.title"]}</h2></div>
      <p>{fill(m["solved.text"], { time: formatClock(seconds) })}</p>
    </div>
  {/if}
</section>

<style>
  .panel-amber,
  .panel-cyan {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px 16px;
    background: var(--panel);
  }

  .panel-amber {
    border: 1px solid var(--amber);
    box-shadow: 0 0 16px rgba(255, 178, 62, 0.25);
  }

  .panel-cyan {
    border: 1px solid var(--cyan);
    box-shadow: 0 0 16px rgba(56, 225, 255, 0.2);
  }

  .panel-cyan.bad {
    border-color: var(--paint-red);
    box-shadow: 0 0 16px rgba(255, 90, 90, 0.25);
  }

  .head {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .panel-amber h2 {
    color: var(--amber);
  }

  .panel-cyan h2 {
    color: var(--cyan);
  }

  .panel-cyan.bad h2 {
    color: var(--paint-red);
  }

  .tag {
    flex-shrink: 0;
    padding: 3px 8px;
    border: 1px solid var(--amber);
    color: var(--amber);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  p {
    margin: 0;
    color: var(--text);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.45;
  }

  .quiet {
    color: var(--muted);
    font-size: 13px;
  }

  .stepper {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }

  .steps {
    display: flex;
    gap: 6px;
  }

  .step,
  .next {
    min-width: 44px;
    min-height: 44px;
    background: none;
    border: 1px solid rgba(255, 178, 62, 0.4);
    color: var(--muted);
    font-family: var(--font);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    cursor: pointer;
  }

  .step.done {
    color: var(--dim);
  }

  .step[aria-pressed="true"] {
    background: rgba(255, 178, 62, 0.14);
    border-color: var(--amber);
    color: var(--amber);
  }

  .next {
    padding: 0 14px;
    border-color: var(--amber);
    color: var(--amber);
    font-size: 12px;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .next:disabled {
    border-color: var(--line-soft);
    color: var(--dim);
    cursor: default;
  }
</style>
