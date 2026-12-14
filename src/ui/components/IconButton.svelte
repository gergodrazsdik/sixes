<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The icon button: 44×44, transparent, a cyan line and a cyan stroke icon (docs/design.md,
  "Components"). The label is spoken, not shown. A link with `href`, else a button.
-->
<script lang="ts">
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";

  interface Props {
    icon: IconName;
    /** The spoken name: what the button does. */
    label: string;
    href?: string;
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    /** Icon stroke, as the mockups set it per icon. */
    stroke?: number;
  }

  const { icon, label, href, disabled = false, onclick, stroke = 2.2 }: Props = $props();
</script>

{#if href && !disabled}
  <a class="icon-button" {href} aria-label={label} {onclick}><Icon name={icon} {stroke} /></a>
{:else}
  <button class="icon-button" type="button" aria-label={label} {disabled} {onclick}>
    <Icon name={icon} {stroke} />
  </button>
{/if}

<style>
  .icon-button {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin: 0;
    padding: 0;
    background: none;
    border: 1px solid var(--line);
    color: var(--cyan);
    cursor: pointer;
  }

  /* docs/design.md, "Control states", as the secondary button. */
  @media (hover: hover) {
    .icon-button:hover {
      border-color: var(--cyan);
    }
  }

  .icon-button:active {
    background: var(--cyan-fill);
  }

  .icon-button:disabled {
    border-color: var(--line-soft);
    color: var(--dim);
    cursor: default;
  }
</style>
