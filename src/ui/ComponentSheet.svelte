<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The component sheet at /components (not linked): every base component from docs/design.md with the
  app's real labels, as the mockups place them, plus the states the design doesn't draw (disabled
  here; hover, pressed and focus in `just screens`). For checking the look against the mockups.
-->
<script lang="ts">
  import { catalogues, pickLanguage, type MessageKey } from "../i18n/messages";
  import Button from "./components/Button.svelte";
  import Clock from "./components/Clock.svelte";
  import Icon from "./components/Icon.svelte";
  import IconButton from "./components/IconButton.svelte";
  import LevelSign from "./components/LevelSign.svelte";
  import Panel from "./components/Panel.svelte";
  import Progress from "./components/Progress.svelte";
  import Tag from "./components/Tag.svelte";

  const language = pickLanguage(navigator.languages);
  const m = catalogues[language];
  document.documentElement.lang = language;

  const levels: readonly MessageKey[] = ["level.easy", "level.medium", "level.hard", "level.expert", "level.master"];
</script>

<main>
  <!-- The play screen's top bar (04-play): home, level sign, clock, pause; then progress. -->
  <div class="bar">
    <IconButton icon="back" label={m["nav.home"]} />
    <LevelSign label={m["level.hard"]} />
    <Clock seconds={221} label={m["clock.label"]} />
    <IconButton icon="pause" label={m["nav.pause"]} stroke={2.6} />
  </div>
  <Progress value={12} total={26} label={m["progress.label"]} />

  <div class="signs">
    {#each levels as level (level)}
      <LevelSign label={m[level]} />
    {/each}
  </div>

  <div class="row">
    <Clock seconds={0} label={m["clock.label"]} />
    <Clock seconds={3599} label={m["clock.label"]} />
    <Clock seconds={3821} label={m["clock.label"]} />
    <Tag label={m["tag.noHints"]} />
  </div>

  <Progress value={0} total={26} label={m["progress.label"]} />
  <Progress value={26} total={26} label={m["progress.label"]} />

  <!-- Home (01-home): the Continue panel, the primary button, two secondary buttons. -->
  <Panel>
    <div class="continue">
      <span class="continue-title">{m["action.continue"]}</span>
      <IconButton icon="forward" label={m["action.continue"]} />
    </div>
    <Progress value={12} total={26} label={m["progress.label"]} />
  </Panel>

  <Button variant="primary">{m["action.newGame"]}</Button>
  <div class="pair">
    <Button>
      {#snippet icon()}<Icon name="trophy" size={20} stroke={2} />{/snippet}
      {m["action.bestTimes"]}
    </Button>
    <Button>
      {#snippet icon()}<Icon name="help" size={20} stroke={2} />{/snippet}
      {m["action.howToPlay"]}
    </Button>
  </div>

  <!-- Disabled: not drawn in the design; proposed (Q-0004). -->
  <Button variant="primary" disabled>{m["action.newGame"]}</Button>
  <div class="pair">
    <Button disabled>
      {#snippet icon()}<Icon name="trophy" size={20} stroke={2} />{/snippet}
      {m["action.bestTimes"]}
    </Button>
    <div class="row">
      <IconButton icon="settings" label={m["nav.settings"]} stroke={2} />
      <IconButton icon="undo" label={m["action.undo"]} disabled />
    </div>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 20px;
    max-width: 440px;
    margin: 0 auto;
    padding: 28px 24px 24px;
  }

  .bar {
    display: flex;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
  }

  .signs,
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .continue {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .continue-title {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }
</style>
