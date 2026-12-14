<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Copy link to this puzzle (Paused and Solved, and the desktop top bar). "Link copied" feedback (design.md, "Not
  drawn yet"): the label says so, with a check, for two seconds, and a screen reader hears it.
-->
<script lang="ts">
  import type { Catalogue } from "../../i18n/messages";
  import Button from "../components/Button.svelte";
  import Icon from "../components/Icon.svelte";

  interface Props {
    m: Catalogue;
    /** The puzzle's address, from puzzleLink(). */
    href: string;
    /** A full-width secondary button (Paused), or a quiet text link (Solved). */
    quiet?: boolean;
    /** The desktop top bar's smaller button, labelled "Copy link". */
    small?: boolean;
  }

  const { m, href, quiet = false, small = false }: Props = $props();

  let copied = $state(false);
  let failed = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy(): Promise<void> {
    const url = new URL(href, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
      failed = false;
    } catch {
      failed = true;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied = false;
      failed = false;
    }, 2000);
  }

  const label = $derived(
    copied ? m["link.copied"] : failed ? m["link.copyFailed"] : small ? m["link.copyShort"] : m["link.copy"],
  );
</script>

{#if quiet}
  <button class="quiet" type="button" onclick={copy}>
    <Icon name={copied ? "check" : "link"} size={20} />
    <span>{label}</span>
  </button>
{:else}
  <Button {small} onclick={copy}>
    {#snippet icon()}<Icon name={copied ? "check" : "link"} />{/snippet}
    {label}
  </Button>
{/if}
<span class="sr" role="status">{copied ? m["link.copied"] : ""}</span>

<style>
  .quiet {
    display: inline-flex;
    gap: 10px;
    align-items: center;
    justify-content: center;
    align-self: center;
    min-height: 44px;
    padding: 0 12px;
    background: none;
    border: 0;
    color: var(--cyan);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
    cursor: pointer;
  }

  @media (hover: hover) {
    .quiet:hover {
      color: var(--text);
    }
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
