<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Solved (docs/design.md, "Screens", 10-solved): the lit digit tiles and the SOLVED sign; "New best"
  when it beat the level's best; the solving time, the hint penalty and the final time with the
  previous best; the techniques the solve needed, the hardest in amber; Next puzzle, Change level,
  Best times and Copy link. Solved ends the game: leaving it replaces the game's history entry, so
  back doesn't open the solved puzzle afresh. The mockup's "Wrong digits" line was dropped (Q-0006).
-->
<script lang="ts">
  import { TECH_TIER, type Puzzle, type TechId } from "../../engine";
  import { FILL_PENALTY_S, HINT_PENALTY_S, type Recorded } from "../../game/scoring";
  import { techName } from "../../i18n/hints";
  import { fill, type Catalogue, type Language } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import { formatClock } from "../time";
  import { router } from "../router.svelte";
  import CopyLink from "./CopyLink.svelte";

  interface Props {
    m: Catalogue;
    language: Language;
    puzzle: Puzzle;
    recorded: Recorded;
    /** Seconds played, without the penalty. */
    elapsed: number;
    hints: number;
    /** Times Fill notes was used. */
    fills: number;
    /** The puzzle's address. */
    link: string;
    onnext: () => void;
    onlevels: () => void;
  }

  const { m, language, puzzle, recorded, elapsed, hints, fills, link, onnext, onlevels }: Props = $props();

  const tones = ["cyan", "magenta", "amber", "amber", "cyan", "magenta"] as const;
  const level = $derived(puzzle.level);
  const newBest = $derived(recorded.result.best && recorded.previousBest !== null);
  /** The techniques, easiest first; the hardest is lit. */
  const techs = $derived(
    (Object.entries(puzzle.counts) as [TechId, number][])
      .filter(([, n]) => n > 0)
      .sort(([a, x], [b, y]) => TECH_TIER[a] - TECH_TIER[b] || y - x),
  );
  const tiers = $derived(techs.map(([tech]) => TECH_TIER[tech]));
  /** The hardest tier, lit only when the solve needed more than one. */
  const hardest = $derived(new Set(tiers).size > 1 ? Math.max(...tiers) : null);
</script>

<main>
  <div class="tiles" aria-hidden="true">
    {#each tones as tone, i (i)}
      <span class="tile {tone}">{i + 1}</span>
    {/each}
  </div>

  <div class="head">
    <h1>{m["solved.title"]}</h1>
    {#if newBest}
      <p class="best">
        <Icon name="trophy" size={18} />
        {fill(m["solved.newBest"], { level: m[`levelIn.${level}`] })}
      </p>
    {/if}
  </div>

  <div class="times">
    <dl>
      <div>
        <dt>{m["solved.solvingTime"]}</dt>
        <dd>{formatClock(elapsed)}</dd>
      </div>
      <!-- "No hints" only when no help at all was used: Fill notes counts as a hint (T-0041). -->
      {#if hints > 0 || fills === 0}
        <div>
          <dt>
            {hints === 0
              ? m["solved.noHints"]
              : fill(hints === 1 ? m["count.hint"] : m["count.hints"], { count: hints })}
          </dt>
          <dd>+ {formatClock(hints * HINT_PENALTY_S)}</dd>
        </div>
      {/if}
      {#if fills > 0}
        <div>
          <dt>{fill(m["solved.fills"], { count: fills })}</dt>
          <dd>+ {formatClock(fills * FILL_PENALTY_S)}</dd>
        </div>
      {/if}
    </dl>
    <div class="final">
      <div>
        <p class="final-label">{m["solved.finalTime"]}</p>
        {#if recorded.previousBest}
          <p class="previous">{fill(m["solved.previousBest"], { time: formatClock(recorded.previousBest.time) })}</p>
        {/if}
      </div>
      <p class="final-time">{formatClock(recorded.result.time)}</p>
    </div>
  </div>

  {#if techs.length}
    <section aria-labelledby="techs-title">
      <h2 id="techs-title">{m["solved.techniques"]}</h2>
      <ul class="techs">
        {#each techs as [tech, count] (tech)}
          <li class={{ hardest: TECH_TIER[tech] === hardest }}>{count} × {techName(tech, language)}</li>
        {/each}
      </ul>
    </section>
  {/if}

  <div class="actions">
    <Button variant="primary" onclick={onnext}>{fill(m["solved.next"], { level: m[`levelIn.${level}`] })}</Button>
    <div class="pair">
      <Button onclick={onlevels}>{m["solved.changeLevel"]}</Button>
      <Button
        onclick={() => {
          router.go("/scores", { replace: true });
        }}
      >
        {m["action.bestTimes"]}
      </Button>
    </div>
    <CopyLink {m} href={link} quiet />
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-width: 440px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(28px, env(safe-area-inset-top)) 24px max(16px, env(safe-area-inset-bottom));
  }

  .tiles {
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  .tile {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 1.5px solid currentColor;
    font-size: 22px;
    font-weight: 700;
  }

  .tile.cyan {
    color: var(--cyan);
    text-shadow: 0 0 10px var(--cyan);
    box-shadow: 0 0 10px rgba(56, 225, 255, 0.35);
  }

  .tile.magenta {
    color: var(--magenta);
    text-shadow: 0 0 10px var(--magenta);
    box-shadow: 0 0 10px rgba(255, 61, 154, 0.35);
  }

  .tile.amber {
    color: var(--amber);
    text-shadow: 0 0 10px var(--amber);
    box-shadow: 0 0 10px rgba(255, 178, 62, 0.35);
  }

  .head {
    display: flex;
    flex-direction: column;
    gap: 14px;
    align-items: center;
  }

  h1 {
    margin: 0;
    padding-left: 0.12em;
    color: var(--magenta);
    font-size: 56px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    text-shadow:
      0 0 18px rgba(255, 61, 154, 0.65),
      0 0 4px rgba(255, 61, 154, 0.5);
  }

  .best {
    display: inline-flex;
    gap: 10px;
    align-items: center;
    margin: 0;
    padding: 8px 14px;
    border: 1px solid var(--amber);
    color: var(--amber);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .times {
    padding: 16px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  dl {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--line);
  }

  dl div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }

  dt {
    color: var(--muted);
    font-size: 15px;
  }

  dd {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .final {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    padding-top: 12px;
  }

  .final p {
    margin: 0;
  }

  .final-label {
    font-size: 16px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .previous {
    color: var(--muted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .final-time {
    color: var(--amber);
    font-size: 40px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    text-shadow: 0 0 14px rgba(255, 178, 62, 0.5);
  }

  h2 {
    margin: 0 0 10px;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .techs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .techs li {
    padding: 5px 9px;
    border: 1px solid var(--line-soft);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .techs li.hardest {
    border-color: var(--amber);
    color: var(--amber);
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-top: auto;
  }

  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
</style>
