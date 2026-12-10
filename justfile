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
    echo "Infrastructure:"
    check tofu                 "https://opentofu.org/docs/intro/install/"
    check tflint               "https://github.com/terraform-linters/tflint#installation"
    check checkov              "uv tool install checkov"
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
lint: lint-repo lint-app lint-infra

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

# OpenTofu: fmt, validate (each root, without a backend), TFLint and Checkov (the infra-static workflow)
[group('check')]
lint-infra:
    #!/usr/bin/env bash
    set -euo pipefail
    [ -d infra ] || { echo "no infrastructure yet"; exit 0; }
    scripts/with-tool.sh tofu fmt -check -recursive infra
    for root in infra/*/; do
      echo "validate: $root"
      scripts/with-tool.sh tofu -chdir="$root" init -backend=false -input=false -lockfile=readonly >/dev/null
      scripts/with-tool.sh tofu -chdir="$root" validate -no-color
    done
    scripts/with-tool.sh tflint --init --config "$PWD/.tflint.hcl"
    scripts/with-tool.sh tflint --recursive --config "$PWD/.tflint.hcl"
    scripts/with-tool.sh checkov --config-file .checkov.yaml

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

# Draw the app icons into public/icons/ (scripts/icons.ts), to commit after changing the drawing
[group('dev')]
icons:
    pnpm run icons

# Re-record the seed list (tests/engine/recorded-seeds.json); only together with a raised GENERATOR_VERSION
[group('dev')]
record-seeds:
    RECORD_SEEDS=1 pnpm exec vitest run tests/engine/seeds.test.ts
    pnpm exec prettier --write tests/engine/recorded-seeds.json

# Format the app's code and config (Prettier)
[group('dev')]
format:
    pnpm run format

# Shell for the bootstrap recipes, run in infra/bootstrap: does the state Key Vault exist (its name
# resolves)? Without getent, a name_suffix or working DNS it can't tell, and answers yes.
_state_vault_check := 'suffix=$(sed -n "s/^[[:space:]]*name_suffix[[:space:]]*=[[:space:]]*\"\([a-z0-9]*\)\".*/\1/p" bootstrap.auto.tfvars 2>/dev/null || true); state_exists() { [ -z "$suffix" ] || ! command -v getent >/dev/null || ! getent hosts login.microsoftonline.com >/dev/null || getent hosts "kv-sixes-tf-$suffix.vault.azure.net" >/dev/null; }'

# First bootstrap run only: local, unencrypted state until `just bootstrap-migrate` (maintainer; infra/bootstrap/README.md)
[group('bootstrap')]
bootstrap-first-run:
    #!/usr/bin/env bash
    set -euo pipefail
    cd infra/bootstrap
    if [ -f first_run_override.tf ]; then
      echo "bootstrap: the first run is already set up"
      exit 0
    fi
    if grep -qs '"azurerm"' .terraform/terraform.tfstate; then
      {{ _state_vault_check }}
      if state_exists; then
        echo "error: this checkout already uses the remote state, so the first run is over" >&2
        exit 1
      fi
      # A plan tried the remote state before it existed: forget that backend (not state).
      rm .terraform/terraform.tfstate
    fi
    cat > first_run_override.tf <<'EOF'
    # Written by `just bootstrap-first-run`; removed by `just bootstrap-migrate`.
    # The first run can't use the storage account and Key Vault it creates.
    terraform {
      backend "local" {}
      encryption {
        method "unencrypted" "first_run" {}
        state {
          method = method.unencrypted.first_run
        }
        plan {
          method = method.unencrypted.first_run
        }
      }
    }
    EOF
    echo "bootstrap: first run, with local unencrypted state. Next: just bootstrap-apply, then just bootstrap-migrate."

# Plan the bootstrap (maintainer; needs `az login` and a GitHub token)
[group('bootstrap')]
bootstrap-plan: (_bootstrap "plan")

# Apply the bootstrap after showing the plan (maintainer only, never agents)
[group('bootstrap')]
bootstrap-apply: (_bootstrap "apply")

# Move the bootstrap's state from the first run into the storage account, encrypted (maintainer only, never agents)
[group('bootstrap')]
bootstrap-migrate:
    #!/usr/bin/env bash
    set -euo pipefail
    cd infra/bootstrap
    if [ ! -f first_run_override.tf ] || [ ! -s terraform.tfstate ]; then
      echo "error: nothing to migrate; run just bootstrap-first-run and just bootstrap-apply first" >&2
      exit 1
    fi
    if [ -z "${GITHUB_TOKEN:-}" ]; then GITHUB_TOKEN=$(gh auth token); export GITHUB_TOKEN; fi
    tmp=$(mktemp -d)
    restore() {
      rm -f migrate_override.tf
      if [ -f "$tmp/first_run_override.tf" ]; then mv "$tmp/first_run_override.tf" .; fi
      rm -rf "$tmp"
    }
    trap restore EXIT
    mv first_run_override.tf "$tmp/"
    # Read the unencrypted local state once; everything written is encrypted.
    cat > migrate_override.tf <<'EOF'
    terraform {
      encryption {
        method "unencrypted" "migrate" {}
        state {
          method = method.aes_gcm.state
          fallback {
            method = method.unencrypted.migrate
          }
        }
      }
    }
    EOF
    tofu init -lockfile=readonly -migrate-state
    rm -f migrate_override.tf "$tmp/first_run_override.tf"
    tofu plan -input=false
    echo "bootstrap: state migrated. If the plan above shows no changes, delete the local plaintext copies:"
    echo "  rm infra/bootstrap/terraform.tfstate infra/bootstrap/terraform.tfstate.backup"

[private]
_bootstrap command:
    #!/usr/bin/env bash
    set -euo pipefail
    cd infra/bootstrap
    if [ ! -f bootstrap.auto.tfvars ]; then
      echo "error: copy infra/bootstrap/bootstrap.auto.tfvars.example to bootstrap.auto.tfvars and fill it in" >&2
      exit 1
    fi
    if [ -f first_run_override.tf ]; then
      echo "bootstrap: first run (local, unencrypted state)"
    else
      {{ _state_vault_check }}
      if ! state_exists; then
        echo "error: the state Key Vault kv-sixes-tf-$suffix isn't there. On a first run, run just bootstrap-first-run first." >&2
        exit 1
      fi
      echo "bootstrap: remote state (encrypted)"
    fi
    if [ -z "${GITHUB_TOKEN:-}" ]; then GITHUB_TOKEN=$(gh auth token); export GITHUB_TOKEN; fi
    tofu init -input=false -lockfile=readonly
    tofu {{ command }} -input=false

# Apply the merge settings and the rulesets in .github/rulesets/ (maintainer; needs a repo admin gh login)
[group('maintainer')]
github-settings repo="gergodrazsdik/sixes":
    scripts/github-settings.sh {{ repo }}

# Read the merge settings and rulesets back and report differences
[group('maintainer')]
github-settings-check repo="gergodrazsdik/sixes":
    scripts/github-settings.sh --check {{ repo }}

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
