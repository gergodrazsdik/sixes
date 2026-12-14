<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!--
  The digit keys (docs/design.md, "Keys and tools"): each shows its digit and how many are still to
  place; spotlit in amber, finished with a check. Notes mode doesn't change them: the Notes tool shows it.
  A digit's sixth placement plays the region outline around its key, on a canvas over the keys.
  One row of six on a phone; a 3×2 block beside the board (mockups 14 and 16).
-->
<script lang="ts">
  import { countOf } from "../../game/position";
  import type { Play } from "../../game/play.svelte";
  import { fill, type Catalogue } from "../../i18n/messages";
  import Icon from "../components/Icon.svelte";
  import { createEffects, type Effects } from "./effects";
  import { prefs } from "../prefs.svelte";

  interface Props {
    play: Play;
    m: Catalogue;
    /** Three by two, with taller keys, instead of one row. */
    block?: boolean;
  }

  const { play, m, block = false }: Props = $props();

  const DIGITS = [1, 2, 3, 4, 5, 6];

  const keyEls: HTMLElement[] = [];
  let keysEl: HTMLElement | undefined = $state();
  let fxCanvas: HTMLCanvasElement | undefined = $state();
  let fx: Effects | null = null;

  $effect(() => {
    if (!fxCanvas || !keysEl) return;
    const effects = createEffects(fxCanvas, keysEl, () => prefs.still);
    fx = effects;
    return () => {
      effects.destroy();
      fx = null;
    };
  });

  $effect(() => {
    const c = play.celebration;
    const key = c ? keyEls[c.digit - 1] : undefined;
    if (c?.digitDone && key) fx?.outline([key]);
  });
</script>

<div class="stage">
  <div bind:this={keysEl} class="keys" class:block role="group" aria-label={m["keys.label"]}>
    {#each DIGITS as digit (digit)}
      {@const left = 6 - countOf(play.position, digit)}
      <button
        bind:this={keyEls[digit - 1]}
        class="key"
        class:spot={play.spotlight === digit}
        class:done={left <= 0}
        type="button"
        aria-label={left <= 0 ? fill(m["key.allPlaced"], { digit }) : fill(m["key.left"], { digit, left })}
        onclick={() => {
          play.press(digit);
        }}
      >
        {digit}
        {#if left <= 0}
          <Icon name="check" size={12} stroke={3} />
        {:else}
          <span class="caption">×{left}</span>
        {/if}
      </button>
    {/each}
  </div>
  <canvas bind:this={fxCanvas} class="fx" aria-hidden="true"></canvas>
</div>

<style>
  .stage {
    position: relative;
  }

  .fx {
    position: absolute;
    top: -16px;
    left: -16px;
    width: calc(100% + 32px);
    height: calc(100% + 32px);
    pointer-events: none;
  }

  .keys {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
  }

  .block {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  /* The smallest phones (F-0012): narrower gaps keep the keys 44 px wide at 320 px. */
  @media (max-width: 359px) {
    .keys:not(.block) {
      gap: 4px;
    }
  }

  .key {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 58px;
    padding: 0;
    background: var(--panel);
    border: 1px solid rgba(56, 225, 255, 0.55);
    color: var(--cyan);
    font-family: var(--font);
    font-size: 25px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
  }

  .block .key {
    height: 74px;
    font-size: 30px;
  }

  .caption {
    color: var(--muted);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  @media (hover: hover) {
    .key:hover {
      border-color: var(--cyan);
    }
  }

  .key:active {
    background: var(--cyan-fill);
  }

  .spot {
    background: rgba(255, 178, 62, 0.12);
    border: 1.5px solid var(--amber);
    color: var(--amber);
  }

  .spot .caption {
    color: var(--amber);
  }

  .done {
    background: none;
    border-color: var(--line-soft);
    color: var(--dim);
  }
</style>
