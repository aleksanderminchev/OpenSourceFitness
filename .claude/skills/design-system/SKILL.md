---
name: design-system
description: Change the FitnessTracker design system (a Claude "Design System" artifact): add or edit a component, token, colour, logo or usage rule. Use whenever the user asks to design, restyle or adjust a component or token.
---

# Changing the design system

The design system is a Claude artifact made from the "Design System" type:
slug `fe0dd552-4a0a-4fa2-90c2-7abc90f329e5`, https://claude.ai/artifact/YNZKMCLeC6XwYX66sEPq4x (private to the owner).
The owner also edits it by hand in the browser, so never overwrite blindly.

## Steps

1. `list_files` on the slug. Note the live `version`.
2. Read the type's instructions once per session: `read_file` path `SKILL.md`.
3. Get working copies: `read_file` with `paths` for the files you will change (and `project/components/bundle.css`, `project/tokens.json`, `project/README.md` if relevant). Save them under the session scratchpad, mirroring the `project/` layout. If copies from earlier in the session exist, compare their sha256 with `list_files`; a difference means a hand edit, so read the live file again and keep the owner's change.
4. Edit:
   - Components: `project/components/<Name>/preview.html` (line 1: `<!-- @dsCard group="…" height=N width=390 -->`, content inside `<div class="ft-stage">`) and `README.md` (sections **Use**, **Provide**, **Don't**). Shared styles go in `project/components/bundle.css`, `ft-` prefixed, using only token variables.
   - Tokens: `project/tokens.json` (list-shaped families), then regenerate `project/tokens.css` (line 1 must stay `/* FitnessTracker — generated from tokens.json */`) and update `project/api/tokens.md` to match.
   - Usage rules: `project/README.md`. Keep its generated sections ("Consuming this system", "Index") untouched.
5. Render and look before saving: build a page from `tokens.css` + `bundle.css` + the preview body, in both themes (`data-theme="dark"` and `"colourblind"`), and screenshot it with headless Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe --headless=new --screenshot=… --window-size=390,H`). Check text fits, contrast, and touch sizes (56 pt, 44 pt only for the compact exceptions).
6. Update `project/design-system.json` `lastChange` (by, at, via "Claude Code", note), then read the live index once more right before saving.
7. `publish_files` with `mode: "patch"`, `base_version` = the live version, only the changed files. On a conflict: `list_files` again, re-read, merge, retry.
8. Tell the user the design system was "updated" (never "published"), and update SPEC section 9's component table if a component was added or changed.

## Rules

- Gym-first: dark, large targets, one hand, readable at arm's length. Numbers use tabular figures.
- State colours always come with a word, tick or number, never colour alone. Body text contrast ≥ 4.5:1 in both themes.
- Only state changes animate; every duration is 0 under Reduce Motion.
- Example data must be made up or from the public-domain catalogue; never content from paid programs.
