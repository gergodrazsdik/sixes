<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The level sign: the level's name in magenta inside a 2 px magenta border, glowing outside and in
  (docs/design.md, "Components"). A sign, not a button.
-->
<script lang="ts">
  interface Props {
    /** The level's name, from the catalogue. */
    label: string;
  }

  const { label }: Props = $props();
</script>

<span class="sign">{label}</span>

<style>
  .sign {
    display: inline-block;
    padding: 8px 14px;
    border: 2px solid var(--magenta);
    box-shadow:
      0 0 14px rgba(255, 61, 154, 0.45),
      inset 0 0 10px rgba(255, 61, 154, 0.25);
    color: var(--magenta);
    font-size: 16px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: var(--tracking-sign);
    text-shadow: 0 0 10px rgba(255, 61, 154, 0.8);
    text-transform: uppercase;
    white-space: nowrap;
  }
</style>
