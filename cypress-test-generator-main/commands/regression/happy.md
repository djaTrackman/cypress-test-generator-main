---
description: Generates regression happy-path Cypress tests from the latest branch changes
argument-hint: [optional file path or glob]
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git status:*), Read, Write, Edit, Agent
---

# Generate regression happy-path tests

Branch context:
- Status: !`git status --short`
- Diff vs main: !`git diff main...HEAD --stat`
- Files changed: !`git diff main...HEAD --name-only`

## Instructions

Invoke the `change-analyzer` subagent to identify testable changes in application source files (skip test files, README, configs).

Then invoke the `test-generator` subagent with:
- `testType: "regression"`
- `scenario: "happy"`
- `changedFiles: <output from change-analyzer>`
- `targetDir: cypress/e2e/regression`

The generator MUST:
1. Create a separate `{feature}.happy.cy.ts` file per changed component/endpoint
2. Cover the main happy-path scenarios (valid input, successful outcome)
3. Use Cypress patterns from the `cypress-patterns` skill
4. Avoid destructive data manipulation — keep tests idempotent

After generation, list the created files and a coverage summary.

User scope arg (optional): $ARGUMENTS

Write metadata of generated tests to `.cypress-test-generator/last-run.json` (required by `/sync-azure`).
