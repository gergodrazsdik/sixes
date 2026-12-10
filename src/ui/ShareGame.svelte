<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Share Sixes (T-0037): Home's icon button in the top bar, and a secondary button in Settings. It opens
  the system's share sheet with the game's address; where the browser has none, it copies the address
  and says "Link copied" for two seconds, as Copy link does (docs/design.md, "Not drawn yet"): the icon
  becomes a check, the button's label (or, for the icon button, a tag under it) says so, and a screen
  reader hears it.
-->
<script lang="ts">
  import Button from "./components/Button.svelte";
  import Icon from "./components/Icon.svelte";
  import IconButton from "./components/IconButton.svelte";
  import { locale } from "./locale.svelte";
  import { share } from "./share";

  interface Props {
    /** Home's 44 px icon button, rather than Settings' labelled button. */
    compact?: boolean;
  }

  const { compact = false }: Props = $props();

  const m = $derived(locale.m);

  let said = $state<"copied" | "failed" | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function open(): Promise<void> {
    const result = await share({ title: m["app.name"], text: m["share.text"], url: `${location.origin}/` });
    if (result !== "copied" && result !== "failed") return;
    said = result;
    clearTimeout(timer);
    timer = setTimeout(() => {
      said = null;
    }, 2000);
  }

  const note = $derived(said === "copied" ? m["link.copied"] : said === "failed" ? m["link.copyFailed"] : "");
</script>

{#if compact}
  <span class="anchor">
    <IconButton icon={said === "copied" ? "check" : "share"} label={m["share.label"]} stroke={2} onclick={open} />
    {#if note}<span class="tag" aria-hidden="true">{note}</span>{/if}
  </span>
{:else}
  <Button onclick={open}>
    {#snippet icon()}<Icon name={said === "copied" ? "check" : "share"} />{/snippet}
    {note || m["share.action"]}
  </Button>
{/if}
<span class="sr" role="status">{note}</span>

<style>
  .anchor {
    position: relative;
    display: flex;
  }

  /* Under the icon button, in the look of Home's offline tag. */
  .tag {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    z-index: 1;
    padding: 6px 10px;
    background: var(--ground);
    border: 1px solid var(--line-soft);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
    white-space: nowrap;
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
