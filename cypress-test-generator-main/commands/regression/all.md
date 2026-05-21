---
description: Generates regression both happy-path and negative-path Cypress tests from the latest branch changes
argument-hint: [optional file path or glob]
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git status:*), Read, Write, Edit, Agent
---

# Generate regression all tests (happy + negative)

Branch context:
- Status: !`git status --short`
- Diff vs main: !`git diff main...HEAD --stat`
- Files changed: !`git diff main...HEAD --name-only`

## Instructions

Invoke the `change-analyzer` subagent to identify testable changes in application source files (skip test files, README, configs).

Then invoke the `test-generator` subagent TWICE:

**First call:**
- `testType: "regression"`
- `scenario: "happy"`
- `changedFiles: <output from change-analyzer>`
- `targetDir: cypress/e2e/regression`

**Second call:**
- `testType: "regression"`
- `scenario: "negative"`
- `changedFiles: <output from change-analyzer>`
- `targetDir: cypress/e2e/regression`

The generator MUST:
1. For happy-path: create `{feature}.happy.cy.ts` files covering main scenarios (valid input, successful outcome)
2. For negative-path: create `{feature}.negative.cy.ts` files covering error cases, edge cases, validation errors
3. Use Cypress patterns from the `cypress-patterns` skill
4. Avoid destructive data manipulation — keep tests idempotent

After both generations, list all created files and a combined coverage summary.

User scope arg (optional): $ARGUMENTS

Write metadata of generated tests to `.cypress-test-generator/last-run.json` (required by `/sync-azure`).
