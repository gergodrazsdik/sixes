<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The app: the view for the address (router.svelte.ts). Every navigation makes the view again, so
  a new address means a new game and fresh scores. Settings and How to play are sheets over Home,
  kept in the history entry's state.
-->
<script lang="ts">
  import ComponentSheet from "./ComponentSheet.svelte";
  import Home from "./home/Home.svelte";
  import PlayScreen from "./play/PlayScreen.svelte";
  import "./prefs.svelte";
  import { followLink, router } from "./router.svelte";
  import BestTimes from "./scores/BestTimes.svelte";
  import HowToPlay from "./sheets/HowToPlay.svelte";
  import Settings from "./sheets/Settings.svelte";

  const route = $derived(router.route);
</script>

<svelte:document onclick={followLink} />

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
