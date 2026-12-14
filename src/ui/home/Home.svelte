<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Home (docs/design.md, "Screens", 01-home): the offline tag (offline.svelte.ts), the language
  button, Share (T-0037) and Settings; the six neon tiles, the SIXES sign and the tagline over a faint skyline; the
  day streak (Q-0005); Continue with the game in progress; New game, Best times and How
  to play.
-->
<script lang="ts">
  import { savedGame } from "../../game/game.svelte";
  import { progress } from "../../game/position";
  import { finalTime, liveStreak, today } from "../../game/scoring";
  import { fill, languages, type Language } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import IconButton from "../components/IconButton.svelte";
  import { docs } from "../docs";
  import { locale } from "../locale.svelte";
  import { offline } from "../offline.svelte";
  import { router } from "../router.svelte";
  import ShareGame from "../ShareGame.svelte";
  import { formatClock } from "../time";

  const m = $derived(locale.m);

  const tiles = [
    { digit: 1, tone: "cyan" },
    { digit: 2, tone: "magenta" },
    { digit: 3, tone: "amber" },
    { digit: 4, tone: "amber" },
    { digit: 5, tone: "cyan" },
    { digit: 6, tone: "magenta" },
  ] as const;

  // The skyline from mockup 01: buildings, and their lit windows in the three neon colours.
  type Tone = "building" | "amber" | "magenta" | "cyan";
  const skyline: readonly (readonly [number, number, number, number, Tone])[] = [
    [-6, 139, 42, 161, "building"],
    [17, 257, 3, 5, "amber"],
    [44, 190, 26, 110, "building"],
    [55, 263, 3, 5, "amber"],
    [74, 84, 26, 216, "building"],
    [79, 148, 3, 5, "magenta"],
    [85, 139, 3, 5, "magenta"],
    [102, 195, 26, 105, "building"],
    [107, 223, 3, 5, "cyan"],
    [107, 232, 3, 5, "amber"],
    [113, 232, 3, 5, "amber"],
    [130, 132, 34, 168, "building"],
    [135, 241, 3, 5, "magenta"],
    [141, 178, 3, 5, "cyan"],
    [135, 232, 3, 5, "cyan"],
    [172, 78, 26, 222, "building"],
    [177, 169, 3, 5, "cyan"],
    [183, 223, 3, 5, "cyan"],
    [177, 223, 3, 5, "magenta"],
    [206, 216, 34, 84, "building"],
    [211, 271, 3, 5, "cyan"],
    [229, 226, 3, 5, "magenta"],
    [223, 253, 3, 5, "cyan"],
    [244, 184, 26, 116, "building"],
    [249, 221, 3, 5, "magenta"],
    [255, 266, 3, 5, "cyan"],
    [278, 112, 42, 188, "building"],
    [307, 221, 3, 5, "cyan"],
    [322, 207, 54, 93, "building"],
    [339, 262, 3, 5, "amber"],
    [339, 253, 3, 5, "cyan"],
    [380, 152, 42, 148, "building"],
    [385, 252, 3, 5, "amber"],
    [397, 225, 3, 5, "amber"],
  ];

  // Read once per visit: Home is made again each time it's shown.
  const resumed = savedGame(docs);
  const counts = resumed ? progress(resumed.position) : null;
  const streak = liveStreak(docs.scores.read().streak, today());

  const other = $derived(languages.find((l) => l !== locale.language) ?? "en");
  const languageName = (language: Language): string => m[`language.${language}`];

  function newGame(): void {
    router.go("/play", { state: { newGame: true } });
  }

  function sheet(name: "settings" | "help"): void {
    router.go("/", { state: { sheet: name } });
  }
</script>

<main>
  <svg class="skyline" viewBox="0 0 390 300" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    {#each skyline as [x, y, width, height, tone], i (i)}
      <rect {x} {y} {width} {height} class={tone} />
    {/each}
  </svg>

  <div class="bar">
    {#if offline.state === "ready"}
      <!-- 01's offline tag, once the app is cached; nothing before. -->
      <span class="offline"><Icon name="check" size={13} stroke={3} />{m["offline.tag"]}</span>
    {:else}
      <span></span>
    {/if}
    <div class="bar-end">
      <button
        class="language"
        type="button"
        aria-label={fill(m["language.switch"], { language: languageName(other) })}
        onclick={() => {
          locale.set(other);
        }}
      >
        {m["language.short"]}
      </button>
      <ShareGame compact />
      <IconButton
        icon="settings"
        label={m["nav.settings"]}
        stroke={2}
        onclick={() => {
          sheet("settings");
        }}
      />
    </div>
  </div>

  <div class="tiles" aria-hidden="true">
    {#each tiles as tile (tile.digit)}
      <span class="tile {tile.tone}">{tile.digit}</span>
    {/each}
  </div>

  <h1>{m["app.name"]}</h1>
  <p class="tagline">{m["home.tagline"]}</p>
  {#if streak > 1}
    <!-- The day streak (Q-0005), while it lasts. -->
    <p class="streak">{fill(m["home.streak"], { days: streak })}</p>
  {/if}

  <div class="actions">
    {#if resumed && counts}
      <a class="continue" href="/play">
        <span class="continue-text">
          <span class="continue-title">{m["action.continue"]}</span>
          <span class="continue-line">
            {fill(m["home.continueLine"], {
              level: m[`level.${resumed.puzzle.level}`],
              time: formatClock(finalTime(resumed.elapsed, resumed.hints)),
              filled: counts.filled,
              total: counts.total,
            })}
          </span>
          <span class="track" aria-hidden="true">
            <span class="fill" style:width="{counts.total ? (counts.filled / counts.total) * 100 : 0}%"></span>
          </span>
        </span>
        <span class="arrow" aria-hidden="true"><Icon name="forward" size={22} /></span>
      </a>
    {/if}
    <Button variant="primary" onclick={newGame}>{m["action.newGame"]}</Button>
    <div class="pair">
      <Button href="/scores">
        {#snippet icon()}<Icon name="trophy" />{/snippet}
        {m["action.bestTimes"]}
      </Button>
      <Button
        onclick={() => {
          sheet("help");
        }}
      >
        {#snippet icon()}<Icon name="help" />{/snippet}
        {m["action.howToPlay"]}
      </Button>
    </div>
  </div>

  <p class="footer">{m["home.footer"]}</p>
</main>

<style>
  main {
    position: relative;
    z-index: 0;
    display: flex;
    flex-direction: column;
    gap: 20px;
    max-width: 440px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(28px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom));
  }

  /* Behind the top half, fading out downwards. */
  .skyline {
    position: absolute;
    top: 96px;
    left: 0;
    z-index: -1;
    width: 100%;
    height: 300px;
    mask-image: linear-gradient(#000 55%, transparent);
    pointer-events: none;
  }

  .skyline .building {
    fill: var(--panel);
  }

  .skyline .amber,
  .skyline .magenta,
  .skyline .cyan {
    fill-opacity: 0.38;
  }

  .skyline .amber {
    fill: var(--amber);
  }

  .skyline .magenta {
    fill: var(--magenta);
  }

  .skyline .cyan {
    fill: var(--cyan);
  }

  .bar {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }

  .bar-end {
    display: flex;
    gap: 8px;
  }

  .language {
    min-width: 46px;
    height: 44px;
    padding: 0 12px;
    background: none;
    border: 1px solid var(--line);
    color: var(--text);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    cursor: pointer;
  }

  @media (hover: hover) {
    .language:hover {
      border-color: var(--cyan);
    }
  }

  .language:active {
    background: var(--cyan-fill);
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(3, 64px);
    gap: 10px;
    justify-content: center;
    padding-top: 14px;
  }

  .tile {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    background: rgba(10, 15, 20, 0.82);
    border: 2px solid currentColor;
    font-size: 36px;
    font-weight: 700;
    line-height: 1;
  }

  .tile.cyan {
    color: var(--cyan);
    text-shadow: 0 0 10px var(--cyan);
    box-shadow:
      0 0 14px rgba(56, 225, 255, 0.4),
      inset 0 0 10px rgba(56, 225, 255, 0.4);
  }

  .tile.magenta {
    color: var(--magenta);
    text-shadow: 0 0 10px var(--magenta);
    box-shadow:
      0 0 14px rgba(255, 61, 154, 0.4),
      inset 0 0 10px rgba(255, 61, 154, 0.4);
  }

  .tile.amber {
    color: var(--amber);
    text-shadow: 0 0 10px var(--amber);
    box-shadow:
      0 0 14px rgba(255, 178, 62, 0.4),
      inset 0 0 10px rgba(255, 178, 62, 0.4);
  }

  h1 {
    margin: 4px 0 0;
    /* The tracking adds space after the last letter too: pad the start to keep it centred. */
    padding-left: var(--tracking-sign);
    color: var(--magenta);
    font-size: 64px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: var(--tracking-sign);
    text-align: center;
    text-transform: uppercase;
    text-shadow:
      0 0 18px rgba(255, 61, 154, 0.65),
      0 0 4px rgba(255, 61, 154, 0.5);
  }

  .tagline {
    margin: -6px 0 0;
    font-size: 16px;
    text-align: center;
    text-wrap: balance;
  }

  .offline {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 6px 10px;
    background: var(--ground);
    border: 1px solid var(--line-soft);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .offline :global(svg) {
    color: var(--cyan);
  }

  .streak {
    align-self: center;
    margin: 0;
    padding: 5px 10px;
    background: var(--ground);
    border: 1px solid var(--line-soft);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: auto;
  }

  .continue {
    display: flex;
    gap: 16px;
    align-items: center;
    padding: 16px 16px 16px 16px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
    color: var(--text);
    text-decoration: none;
  }

  @media (hover: hover) {
    .continue:hover {
      border-color: var(--cyan);
    }
  }

  .continue-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .continue-title {
    font-size: 18px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .continue-line {
    color: var(--muted);
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }

  .track {
    height: 4px;
    margin-top: 8px;
    background: rgba(56, 225, 255, 0.16);
  }

  .fill {
    display: block;
    height: 100%;
    background: var(--cyan);
    box-shadow: 0 0 8px rgba(56, 225, 255, 0.8);
  }

  .arrow {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    border: 1px solid var(--line);
    color: var(--cyan);
  }

  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .footer {
    margin: 0;
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.14em;
    text-align: center;
    text-transform: uppercase;
  }
</style>
