<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Paused (docs/design.md, "Screens", 09-paused): Home, the level sign; "PAUSED" and the clock in
  amber; the grid hidden while the clock is stopped; how far the game got; Resume, Start over, Copy
  link and Show solution, which ends the game without a score. The mockup's "Wrong digits found"
  line was dropped (Q-0006).
-->
<script lang="ts">
  import type { Level } from "../../engine";
  import { fill, type Catalogue } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import IconButton from "../components/IconButton.svelte";
  import LevelSign from "../components/LevelSign.svelte";
  import { formatClock } from "../time";
  import CopyLink from "./CopyLink.svelte";

  interface Props {
    m: Catalogue;
    level: Level;
    /** The time on the clock, the hint penalty included. */
    seconds: number;
    filled: number;
    total: number;
    hints: number;
    /** The puzzle's address. */
    link: string;
    onresume: () => void;
    onrestart: () => void;
    onreveal: () => void;
  }

  const { m, level, seconds, filled, total, hints, link, onresume, onrestart, onreveal }: Props = $props();
</script>

<main>
  <div class="bar">
    <IconButton icon="home" label={m["nav.home"]} href="/" />
    <LevelSign label={m[`level.${level}`]} />
    <span class="spacer"></span>
  </div>

  <div class="head">
    <h1>{m["paused.title"]}</h1>
    <p class="clock">{formatClock(seconds)}</p>
    <p class="note">{m["paused.hidden"]}</p>
  </div>

  <dl class="stats">
    <div>
      <dt>{m["paused.filled"]}</dt>
      <dd>{fill(m["paused.filledValue"], { filled, total })}</dd>
    </div>
    <div>
      <dt>{m["paused.hints"]}</dt>
      <dd>{hints}</dd>
    </div>
  </dl>

  <div class="actions">
    <Button variant="primary" onclick={onresume}>
      {#snippet icon()}<Icon name="play" size={24} />{/snippet}
      {m["paused.resume"]}
    </Button>
    <Button onclick={onrestart}>
      {#snippet icon()}<Icon name="restart" />{/snippet}
      {m["paused.restart"]}
    </Button>
    <CopyLink {m} href={link} />
    <Button onclick={onreveal}>
      {#snippet icon()}<Icon name="eye" />{/snippet}
      {m["paused.reveal"]}
    </Button>
    <p class="note">{m["paused.revealNote"]}</p>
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
    padding: max(24px, env(safe-area-inset-top)) 24px max(20px, env(safe-area-inset-bottom));
  }

  .bar {
    display: grid;
    grid-template-columns: 44px 1fr 44px;
    align-items: center;
    justify-items: center;
  }

  .bar > :global(:first-child) {
    justify-self: start;
  }

  .head {
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: center;
    padding-top: 22px;
  }

  h1 {
    margin: 0;
    padding-left: 0.12em;
    color: var(--amber);
    font-size: 52px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    text-shadow: 0 0 18px rgba(255, 178, 62, 0.6);
  }

  .clock {
    margin: 0;
    color: var(--amber);
    font-size: 44px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
    text-shadow: 0 0 14px rgba(255, 178, 62, 0.5);
  }

  .note {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    text-align: center;
  }

  .head .note {
    margin-top: 10px;
  }

  .stats {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 16px 16px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  .stats div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }

  dt {
    color: var(--muted);
    font-size: 14px;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  dd {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-top: auto;
  }
</style>
