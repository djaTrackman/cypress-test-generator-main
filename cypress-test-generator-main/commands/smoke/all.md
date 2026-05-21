---
description: Generates smoke both happy-path and negative-path Cypress tests from the latest branch changes (non-mutating only)
argument-hint: [optional file path or glob]
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git status:*), Read, Write, Edit, Agent
---

# Generate smoke all tests (happy + negative)

Branch context:
- Status: !`git status --short`
- Diff vs main: !`git diff main...HEAD --stat`
- Files changed: !`git diff main...HEAD --name-only`

## Instructions

Invoke the `change-analyzer` subagent to identify testable changes in application source files (skip test files, README, configs).

Then invoke the `test-generator` subagent TWICE:

**First call:**
- `testType: "smoke"`
- `scenario: "happy"`
- `changedFiles: <output from change-analyzer>`
- `targetDir: cypress/e2e/smoke`

**Second call:**
- `testType: "smoke"`
- `scenario: "negative"`
- `changedFiles: <output from change-analyzer>`
- `targetDir: cypress/e2e/smoke`

Then invoke the `smoke-filter` subagent to validate that all generated tests are non-mutating.

The generator MUST:
1. For happy-path: create `{feature}.happy.cy.ts` files covering main scenarios
2. For negative-path: create `{feature}.negative.cy.ts` files covering error cases
3. ONLY allow: GET requests, element visibility checks, navigation, status code intercepts (4xx/5xx)
4. FORBID: POST/PUT/PATCH/DELETE, cy.task('db:*'), resource creation
5. Use Cypress patterns from the `cypress-patterns` skill

After both generations and validation, list all created files and a combined coverage summary.

User scope arg (optional): $ARGUMENTS

Write metadata of generated tests to `.cypress-test-generator/last-run.json` (required by `/sync-azure`).
