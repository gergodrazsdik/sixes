<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  Progress: a 4 px track with a glowing cyan fill, and the count beside it, "12 / 26"
  (docs/design.md, "Components").
-->
<script lang="ts">
  interface Props {
    value: number;
    total: number;
    /** The spoken name, from the catalogue. */
    label: string;
    /** The count's text, when not "12 / 26" (desktop: "12 of 26 filled"). */
    text?: string | undefined;
  }

  const { value, total, label, text }: Props = $props();
  const percent = $derived(total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0);
</script>

<div class="progress">
  <div
    class="track"
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={total}
    aria-valuenow={value}
  >
    <div class="fill" style:width="{percent}%"></div>
  </div>
  <span class="count" aria-hidden="true">{text ?? `${String(value)} / ${String(total)}`}</span>
</div>

<style>
  .progress {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .track {
    flex-grow: 1;
    height: 4px;
    background: rgba(56, 225, 255, 0.16);
  }

  .fill {
    height: 100%;
    background: var(--cyan);
    box-shadow: 0 0 10px var(--cyan);
  }

  .count {
    color: var(--muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--tracking-label);
    line-height: 1;
    text-transform: uppercase;
  }
</style>
