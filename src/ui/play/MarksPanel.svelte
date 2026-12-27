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
  import Icon from "../components/Icon.svelte";
  import HintKey from "./HintKey.svelte";
  import { drawStep, keyItems } from "./hintDrawing";

  interface Props {
    play: Play;
    m: Catalogue;
    language: Language;
    /** Show a past hint again (the screen owns the engine worker). */
    onpast: (index: number) => void;
    /** The time the puzzle took, for Solved. */
    seconds: number;
  }

  const { play, m, language, onpast, seconds }: Props = $props();

  const capital = (text: string): string => text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
</script>

<section class="panel" role="status">
  {#if play.marks?.kind === "hint"}
    {const steps = $derived(play.marks.steps)}
    {const hardest = $derived(steps.reduce((a, b) => (b.tier > a.tier ? b : a)))}
    {const last = $derived(steps.at(-1))}
    {const shown = $derived(steps[play.hintStep] ?? hardest)}
    {const key = $derived(
      keyItems(drawStep(steps, play.hintStep, play.marks.position)).filter(
        (item) => item !== "unit" && item !== "place",
      ),
    )}
    {const past = $derived(play.marks.past)}
    {const done = $derived(play.stepsDone)}
    <div class="panel-amber">
      <div class="head">
        <h2>
          {fill(past === null ? m["panel.hint"] : m["panel.pastHint"], { tech: techName(hardest.tech, language) })}
        </h2>
        {#if past === null}
          <span class="tag" title={m["panel.penalty"]}>+{formatClock(HINT_PENALTY_S)}</span>
        {/if}
        <button
          type="button"
          class="close"
          aria-label={m["panel.close"]}
          onclick={() => {
            play.closeMarks();
          }}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      {#if past !== null}
        <!-- Past hints (T-0043): free to see again, newest last. -->
        <div class="past">
          <button
            type="button"
            class="arrow"
            aria-label={m["panel.earlier"]}
            disabled={past === 0}
            onclick={() => {
              onpast(past - 1);
            }}
          >
            <Icon name="back" size={18} />
          </button>
          <span>{fill(m["panel.pastOf"], { n: past + 1, count: play.hintsAt.length })}</span>
          <button
            type="button"
            class="arrow"
            aria-label={m["panel.later"]}
            disabled={past >= play.hintsAt.length - 1}
            onclick={() => {
              onpast(past + 1);
            }}
          >
            <Icon name="forward" size={18} />
          </button>
        </div>
      {/if}
      {#if steps.length > 1}
        <!-- One step at a time: the board draws the one picked here. -->
        <div class="stepper">
          <div class="steps" role="group" aria-label={m["panel.steps"]}>
            {#each steps as step, i (i)}
              <button
                type="button"
                class={["step", { done: done[i] }]}
                aria-pressed={i === play.hintStep}
                aria-label={fill(done[i] ? m["panel.stepDone"] : m["panel.step"], {
                  n: i + 1,
                  tech: techName(step.tech, language),
                })}
                onclick={() => {
                  play.showHintStep(i);
                }}
              >
                {#if done[i]}<Icon name="check" size={18} stroke={2.6} />{:else}{i + 1}{/if}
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
    {const { wrong, left, fromHint } = $derived(play.marks)}
    <div class={["panel-cyan", { bad: wrong.length > 0 }]}>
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
  }

  .head h2 {
    flex: 1;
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

  .close,
  .arrow {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    background: none;
    border: 0;
    color: var(--amber);
    cursor: pointer;
  }

  /* The heading row keeps its height: the button's 44 px reach past it. */
  .close {
    margin: -10px -12px -10px -4px;
  }

  .arrow:disabled {
    color: var(--dim);
    cursor: default;
  }

  .past {
    display: flex;
    gap: 4px;
    align-items: center;
    margin: -6px 0 -4px -12px;
    color: var(--muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    letter-spacing: 0.04em;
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
