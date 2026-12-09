<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The stroke icons from the Neon noir mockups (handover/design/): a 24×24 box, round caps and joins,
  drawn in the current colour. Decorative: the control that holds one carries the label.
-->
<script lang="ts">
  import { ICON_PATHS, type IconName } from "./icons";

  interface Props {
    name: IconName;
    /** Width and height in px. */
    size?: number;
    /** The mockups use 2 to 3.2: heavier for small icons. */
    stroke?: number;
  }

  const { name, size = 22, stroke = 2.2 }: Props = $props();
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke-width={stroke}>
  <path d={ICON_PATHS[name]} />
</svg>

<style>
  svg {
    flex-shrink: 0;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
