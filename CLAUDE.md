@AGENTS.md

## Claude Code

Additions for Claude Code only; everything shared is in AGENTS.md (imported above).

- **Session name:** this repository's session is `sixes`. Start it with `just claude` from the repository root.
- **Peer sessions:** DNS changes go to the `@dns` session (`just claude` in `~/projects/dg-dns`). Ask it; never edit dg-dns from here.
- **Sandbox:** `.claude/settings.json` turns it on, with a network allowlist and deny rules for secrets, state and plan files, modelled on weesite's and dg-dns's. Its `excludedCommands` add to the user settings' list. Some things can't run inside it and run as their own calls outside:
  - signed commits and `gh`: `git commit -F <file>` and `gh pr create --body-file <file>`, each as its own call (no `cd … &&`, pipes, heredocs or `$(...)` around them, or the call stays sandboxed). `git rebase` re-signs every commit, so it is excluded too;
  - `gh run list`, `view`, `watch`, `download` and `rerun`: excluded, and allowed without a prompt, so an agent can read CI results and re-run a failed job;
  - `pnpm install`, `add`, `remove` and `update`: pnpm 12 locks its store under `$XDG_RUNTIME_DIR` (`/run/user/<uid>`), and with `~/.npmrc` hidden inside the sandbox it falls back to a store in `node_modules/`;
  - the dev and preview servers (`just dev`, `pnpm run dev`, `pnpm run preview`): a sandboxed server can't be reached from the browser;
  - `just hooks` (`lefthook install`): the sandbox keeps `.git/hooks` read-only;
  - `az`, and anything that starts OpenTofu providers or TFLint plugins (`tofu init` with providers, `validate`, `plan`, `tflint`). A sandboxed `tofu init` can't write the shared plugin cache: set `TF_PLUGIN_CACHE_DIR` to a directory under `~/.cache` for that call.
- **Looking at the UI:** open pages with Playwright at the design's viewports (390×844, 844×390, 1280×800) and read the screenshots; `just screens` takes them all.
- **Subagents:** give each one its own git worktree and branch, explicit file ownership and its own pull request. Shared files (the tracker, AGENTS.md) belong to the main agent.
