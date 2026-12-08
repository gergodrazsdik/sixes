# sixes task runner. `just` lists the recipes. T-0001 adds the rest (lint, hooks, doctor, ...).

# List the recipes
default:
    @just --list --unsorted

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
