<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  How to play (docs/design.md, "Screens", 13-how-to-play), a sheet over Home: the rule with a sample
  box, "no guessing", and one line per tool; Pick a level opens New game.
-->
<script lang="ts">
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import IconButton from "../components/IconButton.svelte";
  import type { IconName } from "../components/icons";
  import HintKey from "../play/HintKey.svelte";
  import { KEY_ITEMS } from "../play/hintDrawing";
  import { locale } from "../locale.svelte";
  import { router } from "../router.svelte";

  const m = $derived(locale.m);

  /** The sample box: a 2×3 box with every digit once; the magenta ones are a player's. */
  const sample = [
    { digit: 4, yours: false },
    { digit: 2, yours: true },
    { digit: 5, yours: false },
    { digit: 6, yours: true },
    { digit: 3, yours: false },
    { digit: 1, yours: false },
  ] as const;

  const tools: readonly { icon: IconName; name: "notes" | "several" | "pin" | "color" | "check" | "hint" | "fill" }[] =
    [
      { icon: "notes", name: "notes" },
      { icon: "cells", name: "several" },
      { icon: "pin", name: "pin" },
      { icon: "color", name: "color" },
      { icon: "check", name: "check" },
      { icon: "hint", name: "hint" },
      { icon: "fill", name: "fill" },
    ];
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
    <h1>{m["action.howToPlay"]}</h1>
  </div>

  <section class="panel rule" aria-labelledby="rule-title">
    <div>
      <h2 id="rule-title">{m["help.ruleTitle"]}</h2>
      <p>{m["help.rule"]}</p>
    </div>
    <div class="sample" aria-hidden="true">
      {#each sample as cell (cell.digit)}
        <span class={{ yours: cell.yours }}>{cell.digit}</span>
      {/each}
    </div>
  </section>

  <section class="panel" aria-labelledby="guess-title">
    <h2 id="guess-title">{m["help.guessTitle"]}</h2>
    <p>{m["help.guess"]}</p>
  </section>

  <section aria-labelledby="grid-title">
    <h3 id="grid-title">{m["help.gridTitle"]}</h3>
    <ul class="tools">
      {#each tools as tool (tool.name)}
        <li>
          <span class="icon" aria-hidden="true"><Icon name={tool.icon} /></span>
          <p><b>{m[`help.${tool.name}Name`]}</b> {m[`help.${tool.name}`]}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="key-title">
    <h3 id="key-title">{m["help.keyTitle"]}</h3>
    <p class="intro">{m["help.keyIntro"]}</p>
    <HintKey {m} items={KEY_ITEMS} long />
  </section>

  <div class="start">
    <Button
      variant="primary"
      onclick={() => {
        router.go("/play", { state: { newGame: true } });
      }}
    >
      {m["help.pickLevel"]}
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

  .panel {
    padding: 16px 16px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  .rule {
    display: flex;
    gap: 14px;
    align-items: center;
  }

  h2 {
    margin: 0 0 8px;
    color: var(--cyan);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  p {
    margin: 0;
    font-size: 15px;
  }

  .sample {
    display: grid;
    grid-template-columns: repeat(3, 34px);
    flex-shrink: 0;
    gap: 4px;
  }

  .sample span {
    display: grid;
    place-items: center;
    height: 34px;
    border: 1px solid var(--line);
    font-size: 18px;
    font-weight: 600;
  }

  .sample .yours {
    color: var(--magenta);
    font-weight: 500;
  }

  h3 {
    margin: 4px 0 12px;
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .intro {
    margin: 0 0 12px;
    color: var(--muted);
    font-size: 14px;
    line-height: 1.45;
  }

  .tools {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tools li {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .icon {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border: 1px solid var(--line);
    color: var(--cyan);
  }

  .tools p {
    padding-top: 6px;
    color: var(--muted);
    font-size: 14px;
  }

  .tools b {
    color: var(--text);
    font-weight: 600;
  }

  .start {
    display: flex;
    flex-direction: column;
    margin-top: auto;
    padding-top: 8px;
  }
</style>
