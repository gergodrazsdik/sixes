@AGENTS.md

## Claude Code

Additions for Claude Code only; everything shared is in AGENTS.md (imported above).

- **Session name:** this repository's session is `sixes`. Until T-0001 adds `just claude`, start it with `claude --name sixes` from the repository root.
- **Peer sessions:** DNS changes go to the `@dns` session (`just claude` in `~/projects/dg-dns`). Ask it; never edit dg-dns from here.
- **Sandbox:** T-0001 adds `.claude/settings.json` (sandbox on, a network allowlist, deny rules for secrets, state and plan files), modelled on the maintainer's other repositories. Some things can't run inside it and run as their own calls outside:
  - signed commits and `gh`: `git commit -F <file>` and `gh pr create --body-file <file>`, each as its own call (no `cd … &&`, pipes, heredocs or `$(...)` around them, or the call stays sandboxed);
  - `az`, and anything that starts OpenTofu providers or TFLint plugins (`tofu init` with providers, `validate`, `plan`, `tflint`). A sandboxed `tofu init` can't write the shared plugin cache: set `TF_PLUGIN_CACHE_DIR` to a directory under `~/.cache` for that call.
- **Looking at the UI:** open pages with Playwright at the mockup's viewport and read the screenshots; the mockups in `handover/design/` open as plain files.
- **Subagents:** give each one its own git worktree and branch, explicit file ownership and its own pull request. Shared files (the tracker, AGENTS.md) belong to the main agent.
