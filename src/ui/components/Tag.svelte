<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The "no hints" tag: cyan text and a cyan check in a 1 px cyan line, 11 px uppercase
  (docs/design.md, "Components").
-->
<script lang="ts">
  import Icon from "./Icon.svelte";

  interface Props {
    /** The tag's text, from the catalogue. */
    label: string;
  }

  const { label }: Props = $props();
</script>

<span class="tag"><Icon name="check" size={11} stroke={3.2} />{label}</span>

<style>
  .tag {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    padding: 3px 7px;
    border: 1px solid var(--cyan);
    color: var(--cyan);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: var(--tracking-label);
    line-height: 1;
    text-transform: uppercase;
    white-space: nowrap;
  }
</style>
