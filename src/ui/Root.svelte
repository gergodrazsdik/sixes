<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The app: the view for the address (router.svelte.ts). Every navigation makes the view again, so
  a new address means a new game and fresh scores. Settings and How to play are sheets over Home,
  kept in the history entry's state. After a navigation, focus moves to the new view's heading
  (focus.ts). A new version of the app (offline.svelte.ts) takes over where it can't interrupt a
  game (T-0038): on a move to Home, its sheets or Best times, and when the app goes to the
  background or comes back on one of them; never on the play screen.
-->
<script lang="ts">
  import { tick, untrack } from "svelte";
  import ComponentSheet from "./ComponentSheet.svelte";
  import { focusView, nameTab } from "./focus";
  import { locale } from "./locale.svelte";
  import { offline } from "./offline.svelte";
  import Home from "./home/Home.svelte";
  import PlayScreen from "./play/PlayScreen.svelte";
  import "./prefs.svelte";
  import { followLink, router } from "./router.svelte";
  import BestTimes from "./scores/BestTimes.svelte";
  import HowToPlay from "./sheets/HowToPlay.svelte";
  import Settings from "./sheets/Settings.svelte";

  const route = $derived(router.route);
  /** Views where reloading into a new version loses nothing and interrupts nothing. */
  const settled = $derived(route.view === "home" || route.view === "scores");

  // A move to a settled view brings in a waiting version: the reload lands on the view just opened.
  $effect(() => {
    if (route.visit === 0 || !settled) return;
    untrack(() => {
      offline.apply();
    });
  });

  function visibility(): void {
    if (settled) offline.apply();
  }

  // The first view keeps the browser's focus; every later one takes it to its heading.
  $effect(() => {
    if (route.visit === 0) return;
    untrack(() => {
      void focusView(locale.m["app.name"], locale.m["app.title"]);
    });
  });

  // The tab's name follows the language too (and names the first view).
  $effect(() => {
    const name = locale.m["app.name"];
    const title = locale.m["app.title"];
    void tick().then(() => {
      nameTab(name, title);
    });
  });
</script>

<svelte:document onclick={followLink} onvisibilitychange={visibility} />

{#key route.visit}
  {#if route.view === "play"}
    <PlayScreen params={route.params} nav={route.state} />
  {:else if route.view === "scores"}
    <BestTimes />
  {:else if route.view === "components"}
    <ComponentSheet />
  {:else if route.state.sheet === "settings"}
    <Settings />
  {:else if route.state.sheet === "help"}
    <HowToPlay />
  {:else}
    <Home />
  {/if}
{/key}
