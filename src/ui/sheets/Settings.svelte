<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Settings (docs/design.md, "Screens", 12-settings), a sheet over Home: the language as a segmented
  control, the Animations switch, the offline status and the version (offline.svelte.ts), with
  Update now while a new version waits (T-0038), How to
  play and Share (T-0037), the source code and the maker's site.
-->
<script lang="ts">
  import { version } from "../../../package.json";
  import { fill, languages } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import IconButton from "../components/IconButton.svelte";
  import Switch from "../components/Switch.svelte";
  import { locale } from "../locale.svelte";
  import { offline } from "../offline.svelte";
  import { prefs } from "../prefs.svelte";
  import { router } from "../router.svelte";
  import ShareGame from "../ShareGame.svelte";

  const m = $derived(locale.m);
  /** After the version: whether a newer one is waiting, once the app is cached. */
  const status = $derived(
    offline.state !== "ready" ? "" : offline.update ? m["offline.updateWaiting"] : m["offline.upToDate"],
  );
  const source = "https://github.com/gergodrazsdik/sixes";
  /** The maker's own site (T-0035). */
  const author = "https://gergodrazsdik.com";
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
    <h1>{m["nav.settings"]}</h1>
  </div>

  <div class="panel">
    <section aria-labelledby="language-title">
      <h2 id="language-title">{m["settings.language"]}</h2>
      <p class="help">{m["settings.languageHelp"]}</p>
      <div class="segments" role="radiogroup" aria-labelledby="language-title">
        {#each languages as language (language)}
          <button
            class="segment"
            class:chosen={locale.language === language}
            type="button"
            role="radio"
            aria-checked={locale.language === language}
            lang={language}
            onclick={() => {
              locale.set(language);
            }}
          >
            {m[`language.${language}`]}
          </button>
        {/each}
      </div>
    </section>

    <section aria-labelledby="animations-title">
      <h2 id="animations-title">{m["settings.animations"]}</h2>
      <p class="help">{m["settings.animationsHelp"]}</p>
      <div class="row">
        <span id="animations-label">{m["settings.sparks"]}</span>
        <Switch
          checked={prefs.animations}
          labelledby="animations-label"
          onchange={(on: boolean) => {
            prefs.setAnimations(on);
          }}
        />
      </div>
    </section>
  </div>

  <!-- 12's offline card. How it looks while the app is cached, or where it can't be. -->
  <section class="offline" class:ready={offline.state === "ready"} aria-live="polite">
    <span class="mark" aria-hidden="true">
      {#if offline.state === "ready"}<Icon name="check" size={18} stroke={3} />{/if}
    </span>
    <span class="offline-text">
      <span class="offline-title">{m[`offline.${offline.state}`]}</span>
      <span class="offline-version">
        {fill(m["offline.version"], { version })}{status ? ` · ${status}` : ""}
      </span>
    </span>
    {#if offline.state === "ready" && offline.update}
      <span class="update">
        <Button
          small
          onclick={() => {
            offline.apply();
          }}
        >
          {#snippet icon()}<Icon name="restart" />{/snippet}
          {m["offline.updateNow"]}
        </Button>
      </span>
    {/if}
  </section>

  <div class="links">
    <Button
      onclick={() => {
        router.go("/", { state: { sheet: "help" } });
      }}
    >
      {#snippet icon()}<Icon name="help" />{/snippet}
      {m["action.howToPlay"]}
    </Button>
    <ShareGame />
    <Button href={source} newTab={m["link.newTab"]}>{m["settings.source"]}</Button>
    <Button href={author} newTab={m["link.newTab"]}>{m["settings.author"]}</Button>
  </div>
  <p class="footer">{m["settings.footer"]}</p>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: 18px;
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
    display: flex;
    flex-direction: column;
    gap: 22px;
    padding: 18px 16px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  .offline {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    padding: 12px 14px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }

  .offline.ready {
    background: rgba(56, 225, 255, 0.08);
    border-color: var(--cyan);
  }

  .mark {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border: 1px solid var(--line);
  }

  .ready .mark {
    background: var(--cyan);
    border: 0;
    color: var(--ground);
  }

  .offline-text {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .offline-title {
    font-size: 15px;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .offline-version {
    color: var(--muted);
    font-size: 13px;
    line-height: 1.3;
  }

  /* Update now, on its own line across the card, under the status. */
  .update {
    display: grid;
    flex-basis: 100%;
  }

  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .help {
    margin: 4px 0 12px;
    color: var(--muted);
    font-size: 14px;
  }

  .segments {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border: 1px solid var(--line);
  }

  .segment {
    height: 44px;
    background: transparent;
    border: 0;
    color: var(--text);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
    cursor: pointer;
  }

  .segment + .segment {
    border-left: 1px solid var(--line);
  }

  @media (hover: hover) {
    .segment:hover {
      background: var(--cyan-fill);
    }
  }

  .segment.chosen {
    background: var(--cyan);
    color: var(--ground);
  }

  .row {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    font-size: 15px;
  }

  /* How to play and Share (T-0037), then the two links out of the game, two by two. */
  .links {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: auto;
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
