# sixes task runner. `just` lists the recipes. Adapted from hu-transit-mcp-remote (MIT-0).

set shell := ["bash", "-euo", "pipefail", "-c"]

# List the recipes
default:
    @just --list --unsorted

# Check that the tools are installed and print install hints
[group('meta')]
doctor:
    #!/usr/bin/env bash
    set -uo pipefail
    missing=0
    check() {
      if command -v "$1" >/dev/null 2>&1; then
        printf '  ok       %s\n' "$1"
      else
        printf '  MISSING  %-22s %s\n' "$1" "$2"
        missing=1
      fi
    }
    echo "Repository:"
    check git                  "https://git-scm.com/downloads"
    check just                 "https://just.systems/man/en/packages.html"
    check lefthook             "https://lefthook.dev/installation/"
    echo "Linters:"
    check markdownlint-cli2    "npm install -g markdownlint-cli2"
    check yamllint             "uv tool install yamllint"
    check typos                "uv tool install typos"
    check editorconfig-checker "https://github.com/editorconfig-checker/editorconfig-checker#installation"
    check shellcheck           "https://github.com/koalaman/shellcheck#installing"
    check actionlint           "https://github.com/rhysd/actionlint/blob/main/docs/install.md"
    check zizmor               "uv tool install zizmor"
    check pinact               "https://github.com/suzuki-shunsuke/pinact#install"
    check gitleaks             "https://github.com/gitleaks/gitleaks#installing"
    echo "App:"
    check node                 "Node 26 (.nvmrc): https://github.com/Schniz/fnm"
    check pnpm                 "pnpm (package.json packageManager): corepack enable pnpm"
    if [ -d node_modules ]; then echo "  ok       node_modules"; else echo "  MISSING  node_modules           pnpm install"; missing=1; fi
    echo "Git settings:"
    if [ "$(git config --bool commit.gpgSign || echo false)" = true ]; then
      echo "  ok       commit.gpgSign"
    else
      echo "  MISSING  commit.gpgSign         git config commit.gpgSign true"
      missing=1
    fi
    exit "$missing"

# Install the git hooks (lefthook.yml)
[group('meta')]
hooks:
    lefthook install

# Every check CI runs, on the whole repository
[group('check')]
lint: lint-repo lint-app

# The repository checks (the lint workflow)
[group('check')]
lint-repo: lint-docs lint-workflows lint-scripts secrets

# The app: ESLint, Prettier and svelte-check (the app workflow; needs `pnpm install`)
[group('check')]
lint-app:
    pnpm run lint
    pnpm run format:check
    pnpm run typecheck

# Markdown, YAML, spelling and editorconfig (handover/ and docs/BRIEF.md are excluded in each tool's config)
[group('check')]
lint-docs:
    git ls-files -z '*.md' | xargs -0 scripts/with-tool.sh markdownlint-cli2
    scripts/with-tool.sh yamllint --strict .
    scripts/with-tool.sh typos
    scripts/with-tool.sh editorconfig-checker

# GitHub workflows: actionlint, zizmor, actions pinned to SHAs
[group('check')]
lint-workflows:
    #!/usr/bin/env bash
    set -euo pipefail
    [ -d .github/workflows ] || { echo "no workflows yet"; exit 0; }
    scripts/with-tool.sh actionlint
    scripts/with-tool.sh zizmor --offline --no-progress .github
    scripts/with-tool.sh pinact run --check

# Shell scripts
[group('check')]
lint-scripts:
    git ls-files -z '*.sh' | xargs -0 -r scripts/with-tool.sh shellcheck

# Secrets in the history and the working tree
[group('check')]
secrets:
    scripts/with-tool.sh gitleaks git --redact --no-banner
    scripts/with-tool.sh gitleaks dir --redact --no-banner .

# Run the dev server (Vite) on localhost:5173
[group('dev')]
dev:
    pnpm run dev

# Build the site into dist/
[group('dev')]
build:
    pnpm run build

# Run the unit tests (Vitest); extra arguments go to Vitest
[group('dev')]
test *args:
    pnpm test {{ args }}

# Run the browser smoke tests (Playwright) against the production build
[group('dev')]
e2e *args:
    pnpm run e2e {{ args }}

# Screenshot the app and the mockups at the mockups' viewports into artifacts/screens/
[group('dev')]
screens *args:
    pnpm run screens {{ args }}

# Format the app's code and config (Prettier)
[group('dev')]
format:
    pnpm run format

# Start Claude Code as a named session, with sibling repos added when they're cloned next to this one (extra arguments are passed through)
[group('dev')]
[positional-arguments]
claude *args:
    #!/bin/sh
    # Sibling repos to add when present, relative to this repo (e.g. "../api ../specs"); empty for none
    siblings=""
    # Session name: the repo's folder, or <repo>-<worktree> inside a Claude worktree
    case $PWD in
      */.claude/worktrees/*) repo=${PWD%%/.claude/worktrees/*}; name=${repo##*/}-${PWD##*/} ;;
      *) repo=$PWD; name=${PWD##*/} ;;
    esac
    for d in $siblings; do
      if [ -d "$repo/$d" ]; then set -- --add-dir "$repo/$d" "$@"; fi
    done
    CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1 exec claude --name "$name" "$@"
