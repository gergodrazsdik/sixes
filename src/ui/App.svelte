<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The placeholder page (T-0002): the Neon noir look on a real page, until the game arrives.
  Modelled on the top half of the Home mockup (handover/design/01-home.html).
-->
<script lang="ts">
  import { catalogues, pickLanguage } from "../i18n/messages";

  const language = pickLanguage(navigator.languages);
  const m = catalogues[language];
  document.documentElement.lang = language;

  const tiles = [
    { digit: 1, tone: "cyan" },
    { digit: 2, tone: "magenta" },
    { digit: 3, tone: "amber" },
    { digit: 4, tone: "amber" },
    { digit: 5, tone: "cyan" },
    { digit: 6, tone: "magenta" },
  ] as const;

  const source = "https://github.com/gergodrazsdik/sixes";
</script>

<main>
  <div class="tiles" aria-hidden="true">
    {#each tiles as tile (tile.digit)}
      <span class="tile {tile.tone}">{tile.digit}</span>
    {/each}
  </div>

  <h1>{m["app.name"]}</h1>
  <p class="tagline">{m["placeholder.tagline"]}</p>

  <section class="panel" aria-labelledby="status-title">
    <h2 id="status-title">{m["placeholder.status.title"]}</h2>
    <p>{m["placeholder.status.body"]}</p>
  </section>

  <section class="panel" aria-labelledby="palette-title">
    <h2 id="palette-title">{m["placeholder.palette.title"]}</h2>
    <ul class="palette">
      <li class="cyan">{m["placeholder.palette.structure"]}</li>
      <li class="magenta">{m["placeholder.palette.yours"]}</li>
      <li class="amber">{m["placeholder.palette.time"]}</li>
    </ul>
  </section>

  <a class="secondary" href={source}>
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M8 7 3 12l5 5M16 7l5 5-5 5M14 4l-4 16" />
    </svg>
    {m["placeholder.source"]}
  </a>

  <p class="footer">{m["placeholder.footer"]}</p>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 440px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(48px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom));
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(3, 64px);
    gap: 10px;
    justify-content: center;
  }

  .tile {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    border: 1.5px solid currentColor;
    font-size: 38px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .tile.cyan {
    color: var(--cyan);
    text-shadow: 0 0 12px rgba(56, 225, 255, 0.7);
    box-shadow:
      0 0 14px rgba(56, 225, 255, 0.45),
      inset 0 0 10px rgba(56, 225, 255, 0.25);
  }

  .tile.magenta {
    color: var(--magenta);
    text-shadow: 0 0 12px rgba(255, 61, 154, 0.7);
    box-shadow:
      0 0 14px rgba(255, 61, 154, 0.45),
      inset 0 0 10px rgba(255, 61, 154, 0.25);
  }

  .tile.amber {
    color: var(--amber);
    text-shadow: 0 0 12px rgba(255, 178, 62, 0.7);
    box-shadow:
      0 0 14px rgba(255, 178, 62, 0.45),
      inset 0 0 10px rgba(255, 178, 62, 0.25);
  }

  h1 {
    margin: 12px 0 0;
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
    margin: 0 0 16px;
    font-size: 16px;
    text-align: center;
    text-wrap: balance;
  }

  .panel {
    padding: 16px 18px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  h2 {
    margin: 0 0 6px;
    color: var(--cyan);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .panel p {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }

  .palette {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .palette li {
    padding-top: 10px;
    border-top: 3px solid currentColor;
  }

  .palette .cyan {
    color: var(--cyan);
    box-shadow: 0 -6px 10px -6px rgba(56, 225, 255, 0.8);
  }

  .palette .magenta {
    color: var(--magenta);
    box-shadow: 0 -6px 10px -6px rgba(255, 61, 154, 0.8);
  }

  .palette .amber {
    color: var(--amber);
    box-shadow: 0 -6px 10px -6px rgba(255, 178, 62, 0.8);
  }

  .secondary {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: center;
    min-height: 52px;
    background: var(--panel);
    border: 1px solid var(--line);
    color: var(--text);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-decoration: none;
    text-transform: uppercase;
  }

  .secondary svg {
    fill: none;
    stroke: var(--cyan);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .secondary:hover {
    border-color: var(--cyan);
  }

  /* Proposed focus ring (design.md, "Not drawn yet"; tracker Q-0004): --text, offset from the
    control, so it differs from the cyan borders and the magenta selection. */
  .secondary:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }

  .footer {
    margin: auto 0 0;
    padding-top: 16px;
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.14em;
    text-align: center;
    text-transform: uppercase;
  }
</style>
