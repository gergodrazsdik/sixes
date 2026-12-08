# Handover material

Temporary. What Sixes starts from: the working proof of concept, the screen mockups, and notes on the infrastructure. It was written on 2026-12-08, before any game code, and the last task of version 1.0 deletes it (T-0028). Until then the linters skip this folder.

| Path | What it is | Use it for |
| --- | --- | --- |
| [poc/](poc/README.md) | The proof of concept: one self-contained HTML file, with its engine and page template as separate sources | The engine to port (milestone 2), the behaviour to match (milestone 3), the effects code |
| [design/](design/README.md) | Sixteen static HTML mockups of the Neon noir design | What each screen looks like; compare your screenshots with them |
| [infra.md](infra.md) | Infrastructure notes: the model repositories, what a Static Web App changes, the custom domain and the DNS hand-over | Milestone 1, starting with ADR 0001 |

The specifications are in `docs/`: [BRIEF.md](../docs/BRIEF.md) for the system, [design.md](../docs/design.md) for the look, [TRACKER.md](../docs/TRACKER.md) for the order of work. Where this folder and `docs/` differ, `docs/` wins.

Two things here are known to be unverified:

- The mockups were generated and never rendered by their author (tracker F-0004).
- The proof of concept is light-themed and looks nothing like Neon noir. It is the reference for behaviour and for the engine, not for the look.
