<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The panel in the footer's place (docs/design.md, "Keys and tools"; mockup 06): a hint, what Check
  found, or that the puzzle is solved. The hint panel is the design's: amber line and glow, "Hint ·
  technique", the penalty tag, the explanation. Check and Solved are proposed in its shape, in cyan
  (red for wrong digits); the Solved screen replaces the last one (T-0023). It's a live region, so
  a screen reader reads what appears.
-->
<script lang="ts">
  import type { Play } from "../../game/play.svelte";
  import { HINT_PENALTY_S } from "../../game/scoring";
  import { describeStep, techName } from "../../i18n/hints";
  import { fill, type Catalogue, type Language } from "../../i18n/messages";
  import { formatClock } from "../time";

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
    <div class="panel-amber">
      <div class="head">
        <h2>{fill(m["panel.hint"], { tech: techName(hardest.tech, language) })}</h2>
        <span class="tag" title={m["panel.penalty"]}>+{formatClock(HINT_PENALTY_S)}</span>
      </div>
      {#if steps.length === 1}
        <p>{describeStep(hardest, language)}</p>
      {:else}
        <ol>
          {#each steps as step, i (i)}
            <li><b>{capital(techName(step.tech, language))}.</b> {describeStep(step, language)}</li>
          {/each}
        </ol>
      {/if}
      {#if last && "place" in last}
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
  .panel {
    margin-top: auto;
  }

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

  p,
  ol {
    margin: 0;
    color: var(--text);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.45;
  }

  ol {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-left: 1.3em;
  }

  .quiet {
    color: var(--muted);
    font-size: 13px;
  }
</style>
