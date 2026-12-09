<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The clock: elapsed time in amber, 600 weight, 30 px, with a soft amber glow (docs/design.md,
  "Components"). mm:ss, and h:mm:ss from an hour on.
-->
<script lang="ts">
  import { formatClock } from "../time";

  interface Props {
    seconds: number;
    /** The spoken name, from the catalogue. */
    label: string;
  }

  const { seconds, label }: Props = $props();
</script>

<span class="clock" role="timer" aria-label={label}>{formatClock(seconds)}</span>

<style>
  .clock {
    color: var(--amber);
    font-size: 30px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1;
    text-shadow: 0 0 12px rgba(255, 178, 62, 0.6);
  }
</style>
