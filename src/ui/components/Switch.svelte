<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The switch (docs/design.md, "Components"): a 60×30 track with a 1.5 px border and a square knob.
  On: cyan border and knob at the right, with the glow. Off (T-0023): the knob at the
  left in --dim, a --line border, no fill and no glow.
-->
<script lang="ts">
  interface Props {
    checked: boolean;
    /** The id of the text that names it. */
    labelledby: string;
    onchange: (checked: boolean) => void;
  }

  const { checked, labelledby, onchange }: Props = $props();
</script>

<button
  class="switch"
  class:on={checked}
  type="button"
  role="switch"
  aria-checked={checked}
  aria-labelledby={labelledby}
  onclick={() => {
    onchange(!checked);
  }}
>
  <span class="knob"></span>
</button>

<style>
  .switch {
    position: relative;
    flex-shrink: 0;
    width: 60px;
    height: 30px;
    margin: 7px 0;
    padding: 0;
    background: transparent;
    border: 1.5px solid var(--line);
    cursor: pointer;
  }

  /* A 44 px touch target around the 30 px track. */
  .switch::before {
    position: absolute;
    inset: -8.5px -1.5px;
    content: "";
  }

  .knob {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 21px;
    height: 21px;
    background: var(--dim);
    transition: left 120ms ease-out;
  }

  .switch.on {
    background: rgba(56, 225, 255, 0.16);
    border-color: var(--cyan);
    box-shadow: 0 0 12px rgba(56, 225, 255, 0.45);
  }

  .on .knob {
    left: 33px;
    background: var(--cyan);
  }

  @media (hover: hover) {
    .switch:hover {
      border-color: var(--cyan);
    }
  }
</style>
