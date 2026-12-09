<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Settings (docs/design.md, "Screens", 12-settings), a sheet over Home: the language as a segmented
  control, the Animations switch, How to play and the source code. The offline status and the
  version join with the service worker (T-0027).
-->
<script lang="ts">
  import { languages } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";
  import IconButton from "../components/IconButton.svelte";
  import Switch from "../components/Switch.svelte";
  import { locale } from "../locale.svelte";
  import { prefs } from "../prefs.svelte";
  import { router } from "../router.svelte";

  const m = $derived(locale.m);
  const source = "https://github.com/gergodrazsdik/sixes";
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

  <div class="links">
    <Button
      onclick={() => {
        router.go("/", { state: { sheet: "help" } });
      }}
    >
      {#snippet icon()}<Icon name="help" />{/snippet}
      {m["action.howToPlay"]}
    </Button>
    <Button href={source} newTab={m["link.newTab"]}>{m["settings.source"]}</Button>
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

  .segment:hover {
    background: var(--cyan-fill);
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
