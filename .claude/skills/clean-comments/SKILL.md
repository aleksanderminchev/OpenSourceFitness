---
name: clean-comments
description: Remove needless comments from FitnessTracker code (the last step of the implementation journey in CLAUDE.md). Use after implementing a change, before the full check and commit, or when asked to tidy comments.
---

# Cleaning comments

Comments should say what the code cannot: why, which spec rule, what is non-obvious. Delete the rest.

## Which files

The files changed in this piece of work: `git diff --name-only` and `git ls-files --others --exclude-standard`, limited to `src/`, `scripts/`, `evals/` and config files (`*.ts`, `*.tsx`, `*.js`, `*.mjs`). Skip generated files (`src/design/tokens.ts`, `src/data/*.json`) and `supabase/` (SQL comments there document the schema).

## Delete

- Comments that repeat the code: `// increment i`, `// return the result`, `// loop over sets`, a JSDoc that only restates the function name and parameter types.
- Commented-out code. Git keeps history.
- Stale comments that no longer match the code (fix the comment instead if the point still matters).
- Notes to yourself or to the reviewer: "now we…", "added this", "fixed bug", "as requested".
- Section banners with nothing to say (`// ---- helpers ----`) in short files.
- Lint-disable comments without a reason; then fix the underlying problem (CLAUDE.md forbids silencing rules).

## Keep

- Why something is done a non-obvious way (`// Expo renders web pages ahead of time in Node, where there is no database`).
- Spec references that tie code to a rule (`(SPEC 4.8)`), and short JSDoc on exported functions that states behaviour a caller needs (units, what null means, what is never changed).
- Header comments of generated files and scripts (what generates them, how to run).
- Test descriptions and the comments inside tests that explain made-up numbers.

## Steps

1. List the files. Read each changed file.
2. Remove or rewrite comments by the rules above, one edit per comment, without touching code.
3. Run `npm run typecheck`, `npm run lint` and `npm test`: comment edits must change nothing else.
4. Report how many comments were removed or rewritten, by file.
