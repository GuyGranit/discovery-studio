# Prepared restore command for `/home/o/workspaces/discovery-studio` (JOB-7029)

Prerequisite for JOB-7023 (phone-width test): that workspace needs a clean
checkout before a builder can run safely there. This job only inspects the
workspace and writes down the exact command and the evidence behind it. It
does **not** run the command — the command is destructive (it clears 132
staged deletions) and Guy has to confirm first.

## What's actually there, checked directly just now

`/home/o/workspaces/discovery-studio` is the primary checkout that every
`discovery-studio-JOB-*` directory (including this one) is a linked worktree
of (`git worktree list`). It is not itself a job worktree.

```
$ git --git-dir=.../discovery-studio/.git --work-tree=.../discovery-studio status
On branch main
Your branch is behind 'origin/main' by 36 commits, and can be fast-forwarded.

Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	deleted:    .dockerignore
	... (131 files total deleted)
	modified:   README.md
```

- `HEAD` = local `main` tip = `81f5503` (`JOB-3482: phone-size (390x844)
  re-walk of the UAT sheet, no regressions found (#15)`).
- `origin/main` = `b084dfc` (`JOB-7025: ...(#51)`), 36 commits ahead of local
  `main`. Restoring to `81f5503` does **not** fast-forward to `origin/main` —
  the brief names `81f5503` specifically, so the prepared command leaves the
  branch pointer alone.
- 132 staged changes, confirmed by `git diff --cached --name-only | wc -l`:
  131 deletions + 1 modification (`README.md`, trimmed from the real project
  README down to a single `# Discovery Studio` line).
- `git status --porcelain` shows only `D ` and `M ` entries (131 and 1
  respectively) — no unstaged changes beyond what's staged, and no `??`
  untracked files. The 131 "deleted" files are already physically gone from
  disk (the working tree currently contains only `.git/` and `README.md`);
  only `README.md` and `.git` remain on disk. The deletions are staged, not
  uncommitted-unstaged, so the working tree already matches the index.
- No merge or rebase in progress (`MERGE_HEAD`, `rebase-merge`,
  `rebase-apply` all absent). No stash entries in this repo's own stash
  (`git stash list` — empty).

So "restore to a clean checkout of main (`81f5503`)" means: discard the
staged deletions and the `README.md` edit, and get the working tree back to
exactly what `81f5503` contains. It is a same-commit cleanup, not a pull.

## Prepared command (NOT yet run)

```
git --git-dir=/home/o/workspaces/discovery-studio/.git \
    --work-tree=/home/o/workspaces/discovery-studio \
    reset --hard HEAD
```

(Equivalently, `cd /home/o/workspaces/discovery-studio && git reset --hard
HEAD` for a normal shell in that directory.)

This resets both the index and the working tree to `HEAD` (`81f5503`):
recreates the 131 deleted files from the commit's tree, reverts `README.md`
to the committed content, and clears all 132 staged entries. No untracked
files exist to clean, so a `git clean` pass is not needed.

After running it, expect:

```
$ git status
On branch main
Your branch is behind 'origin/main' by 36 commits, and can be fast-forwarded.
nothing to commit, working tree clean
```

## Why this needs Guy's confirmation first

`git reset --hard` discards the staged state irrecoverably from the index's
perspective — there is no dangling commit to recover the "131 files deleted,
README trimmed" intent from once this runs (it was never committed, so it
isn't reachable from any ref or the reflog). If that staged deletion was
deliberate in-progress work rather than a stray accident, this command
throws it away. This job does not have enough context to judge that, hence:
prepared, not executed.

## What this job did not do

- Did not modify anything in `/home/o/workspaces/discovery-studio`.
- Did not touch `origin/main` or any remote.
- Did not run the prepared command.
