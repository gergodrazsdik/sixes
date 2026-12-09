<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- The panel: --panel fill and a soft cyan line (docs/design.md, "Components"). -->
<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    children: Snippet;
  }

  const { children }: Props = $props();
</script>

<div class="panel">{@render children()}</div>

<style>
  .panel {
    padding: 14px 16px 16px;
    background: var(--panel);
    border: 1px solid var(--line-soft);
  }
</style>
