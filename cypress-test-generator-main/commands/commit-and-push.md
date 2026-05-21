---
description: Commits the generated tests and pushes to remote
allowed-tools: Bash(git:*), Read, Agent
argument-hint: [optional commit message]
---

# Commit and push generated tests

Status: !`git status --short`

## Procedure

1. Read `.cypress-test-generator/last-run.json` to learn context (test type, file count)
2. If the `cypress-review` skill is available, SUGGEST running `/cypress-review:check` first
3. Stage ONLY the generated test files (from manifest):
   `git add <files from last-run.json>`
4. Build a Conventional Commits message:
   - if $ARGUMENTS non-empty → use as message
   - else: `test(cypress): add {testType} {scenario} tests for {count} features`
5. Commit and push:
   `git commit -m "<message>"`
   `git push origin HEAD`
6. Show the push URL (if visible) and remind the user about `/cypress-tests:sync-azure`
