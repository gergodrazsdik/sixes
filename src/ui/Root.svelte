<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The app: the view for the address (router.svelte.ts). The play view is made again for every
  navigation, so a new address means a new game. Home and Best times are the placeholder until
  T-0022 and T-0023.
-->
<script lang="ts">
  import App from "./App.svelte";
  import ComponentSheet from "./ComponentSheet.svelte";
  import PlayScreen from "./play/PlayScreen.svelte";
  import { followLink, router } from "./router.svelte";

  const route = $derived(router.route);
</script>

<svelte:document onclick={followLink} />

{#if route.view === "play"}
  {#key route.visit}
    <PlayScreen params={route.params} />
  {/key}
{:else if route.view === "components"}
  <ComponentSheet />
{:else}
  <App />
{/if}
