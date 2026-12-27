<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The primary button (one per screen: 60 px, solid cyan, glow) and the secondary button (52 px,
  panel fill, cyan line), docs/design.md "Components". A link with `href`, else a button.
  Hover, pressed and disabled: docs/design.md, "Control states".
-->
<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    variant?: "primary" | "secondary";
    /** Make it a link. Ignored while disabled. */
    href?: string;
    /**
     * Open the link in a new tab. The text is what a screen reader hears after the label, saying
     * so; it isn't shown.
     */
    newTab?: string;
    disabled?: boolean;
    /** 48 px tall with a 14 px label: the desktop top bar's (mockup 16). */
    small?: boolean;
    onclick?: (event: MouseEvent) => void;
    /** An Icon before the label. */
    icon?: Snippet;
    children: Snippet;
  }

  const {
    variant = "secondary",
    href,
    newTab,
    small = false,
    disabled = false,
    onclick,
    icon,
    children,
  }: Props = $props();
</script>

{#if href && !disabled}
  <a
    class={[`button ${variant}`, { small }]}
    {href}
    target={newTab ? "_blank" : undefined}
    rel={newTab ? "noopener noreferrer" : undefined}
    {onclick}
  >
    {@render icon?.()}
    <span>{@render children()}</span>
    {#if newTab}<span class="note">{newTab}</span>{/if}
  </a>
{:else}
  <button class={[`button ${variant}`, { small }]} type="button" {disabled} {onclick}>
    {@render icon?.()}
    <span>{@render children()}</span>
  </button>
{/if}

<style>
  .note {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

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

  /* docs/design.md, "Control states": hover brings the line to full cyan; pressing fills it like a tool that's on. */
  @media (hover: hover) {
    .secondary:hover {
      border-color: var(--cyan);
    }
  }

  .secondary:active {
    background: var(--cyan-fill);
  }

  .small.primary,
  .small.secondary {
    height: 48px;
    min-height: 0;
    padding: 0 16px;
    font-size: 14px;
  }

  .small.primary {
    padding: 0 20px;
  }

  /* Pressing the primary button drops its glow. */
  .primary:active {
    box-shadow: none;
  }

  /* Disabled is the faint line and the dim text of a finished digit key. */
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
