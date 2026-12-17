---
name: spec-change
description: Add, change or remove a feature or decision in docs/SPEC.md for FitnessTracker, keeping every affected section consistent. Use whenever the user asks to "add to the spec" or changes how a feature should work.
---

# Changing the spec

`docs/SPEC.md` is long; edit it in place with exact replacements and check each one applied.

1. Find every section the change touches (`grep -n` the feature's words). Typical set:
   - the date line at the top (append the topic to the list of updates);
   - section 1 assumptions and section 2 decisions, if a decision changes;
   - the v1 list in section 4 (numbered items) and "Later" / "Not planned";
   - the feature's own 4.x section (new ones go before "### Not planned");
   - section 5 screens tree, set-row rules, Settings;
   - section 6 data: planned schema changes under the right milestone;
   - section 7 libraries (must work in Expo Go and on the web, and be free);
   - section 8 tests (one row per area) and evals (cases, scoring, bar);
   - section 9 component table (mark new ones *(to design)* until they exist in the design system);
   - section 10 milestones and their "Done when" lines;
   - section 11 risks; section 13 sources for any facts checked on the web.
2. Respect the hard rules in CLAUDE.md (no accounts, device-only data, free, no app stores, tests first).
3. Facts about outside services (Expo, Apple, Google, Supabase, libraries) change: check them on the web and cite them in section 13.
4. Write plainly: short sentences, tables for options, numbers first, "you" for the user. Keep made-up examples generic; never copy content from paid programs.
5. After editing: grep for leftovers that contradict the change (for example "sign in", "server", "upload" after the device-only decision), and list the sections you changed in your reply.
