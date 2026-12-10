<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The scan (docs/design.md, "Generating a puzzle"): a cyan line with a fading trail sweeps down its
  parent, every 2.2 s while the puzzle is made. `once` sweeps a single time, starting `from`
  milliseconds in, and calls `onend` after; the board uses it to finish the sweep the generating
  board was in, or to play a whole one when there was none. Covers its positioned parent, clipped
  to it. Nothing moves with reduced motion or the Animations setting off (base.css).
-->
<script lang="ts">
  import { SWEEP_MS } from "./scan";

  interface Props {
    once?: boolean;
    /** Milliseconds into the sweep to start from. */
    from?: number;
    onend?: () => void;
  }

  const { once = false, from = 0, onend }: Props = $props();
</script>

<span class="clip" aria-hidden="true">
  <span
    class="scan"
    class:once
    style:animation-duration="{SWEEP_MS}ms"
    style:animation-delay="{-from}ms"
    onanimationend={onend}
  ></span>
</span>

<style>
  .clip {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .scan {
    position: absolute;
    inset: 0;
    animation-name: scan;
    animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
    animation-iteration-count: infinite;
  }

  .scan.once {
    animation-iteration-count: 1;
    animation-fill-mode: forwards;
  }

  .scan::before {
    position: absolute;
    inset: auto 0 100%;
    height: 22%;
    background: linear-gradient(to bottom, transparent, rgba(56, 225, 255, 0.1));
    content: "";
  }

  .scan::after {
    position: absolute;
    inset: -1px 0 auto;
    height: 2px;
    background: var(--cyan);
    box-shadow: 0 0 14px 2px rgba(56, 225, 255, 0.55);
    content: "";
  }

  @keyframes scan {
    0% {
      opacity: 0;
      transform: translateY(0);
    }

    10%,
    85% {
      opacity: 1;
    }

    100% {
      opacity: 0;
      transform: translateY(100%);
    }
  }
</style>
