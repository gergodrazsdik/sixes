<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The primary button (one per screen: 60 px, solid cyan, glow) and the secondary button (52 px,
  panel fill, cyan line), docs/design.md "Components". A link with `href`, else a button.
  Hover, pressed and disabled aren't drawn in the design: proposed here (tracker Q-0004).
-->
<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    variant?: "primary" | "secondary";
    /** Make it a link. Ignored while disabled. */
    href?: string;
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    /** An Icon before the label. */
    icon?: Snippet;
    children: Snippet;
  }

  const { variant = "secondary", href, disabled = false, onclick, icon, children }: Props = $props();
</script>

{#if href && !disabled}
  <a class="button {variant}" {href} {onclick}>
    {@render icon?.()}
    <span>{@render children()}</span>
  </a>
{:else}
  <button class="button {variant}" type="button" {disabled} {onclick}>
    {@render icon?.()}
    <span>{@render children()}</span>
  </button>
{/if}

<style>
  .button {
    display: flex;
    gap: 10px;
    align-items: center;
    justify-content: center;
    margin: 0;
    font-family: var(--font);
    text-decoration: none;
    text-transform: uppercase;
    cursor: pointer;
  }

  .primary {
    height: 60px;
    padding: 0 16px;
    background: var(--cyan);
    border: 0;
    box-shadow: var(--glow-primary);
    color: var(--ground);
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.12em;
  }

  .secondary {
    min-height: 52px;
    padding: 0 12px;
    background: var(--panel);
    border: 1px solid var(--line);
    color: var(--text);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
  }

  .secondary :global(svg) {
    color: var(--cyan);
  }

  /* Proposed (Q-0004): hover brings the line to full cyan; pressing fills it like a tool that's on. */
  .secondary:hover {
    border-color: var(--cyan);
  }

  .secondary:active {
    background: var(--cyan-fill);
  }

  /* Proposed (Q-0004): pressing the primary button drops its glow. */
  .primary:active {
    box-shadow: none;
  }

  /* Proposed (Q-0004): disabled is the faint line and the dim text of a finished digit key. */
  .button:disabled {
    background: transparent;
    border: 1px solid var(--line-soft);
    box-shadow: none;
    color: var(--dim);
    cursor: default;
  }

  .button:disabled :global(svg) {
    color: var(--dim);
  }
</style>
