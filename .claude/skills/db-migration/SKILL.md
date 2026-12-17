---
name: db-migration
description: Add or change a table, column, view or catalogue fix in the FitnessTracker reference database schema (Postgres migrations in supabase/), with pgTAP tests written first. Use for any schema or exercise-data change.
---

# Adding a reference-schema migration

The app keeps data in SQLite on the device; `supabase/migrations` is the Postgres reference schema it mirrors (and the base for an optional server later). Every change is tested.

1. Read SPEC section 6 (the planned changes for the milestone) and section 12.
2. **Test first:** add `supabase/tests/<topic>_test.sql` (pgTAP: `begin; select plan(N); … select * from finish(); rollback;`). Cover the new behaviour, constraints (refused values give `23514`), and for user tables the access rules: own rows only, other users and signed-out (`anon`, `42501`) refused, deletion cascades.
3. Write `supabase/migrations/<yyyymmddHHMMSS>_<topic>.sql`. Idempotent where possible (`if not exists`). Data fixes target built-in rows only (`where user_id is null`). Never edit a migration that has been pushed; add a new one.
4. Run, in PowerShell with Docker Desktop running:
   ```
   $env:PATH = "$env:USERPROFILE\scoop\shims;$env:PATH"
   supabase db reset
   supabase test db
   ```
   All files must pass. RLS-filtered updates do not raise errors: test that nothing changed instead.
5. Once `src/db` exists: add the matching SQLite migration there (bump `user_version`) and its Jest test on `node:sqlite`.
6. Update the spec: section 6 (move the change from "Planned" to the tables), section 8 if tests were added, section 12 with the date and what passed; the README's repo tree if a file was added.
7. If the catalogue migration is ever re-run by hand, the categories migration must be re-run after it (its header says why).
