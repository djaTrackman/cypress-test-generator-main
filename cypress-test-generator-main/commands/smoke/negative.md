---
description: Generates smoke negative-path Cypress tests from the latest branch changes (non-mutating only)
argument-hint: [optional file path or glob]
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git status:*), Read, Write, Edit, Agent
---

# Generate smoke negative-path tests

Branch context:
- Status: !`git status --short`
- Diff vs main: !`git diff main...HEAD --stat`
- Files changed: !`git diff main...HEAD --name-only`

## Instructions

Invoke the `change-analyzer` subagent to identify testable changes in application source files (skip test files, README, configs).

Then invoke the `test-generator` subagent with:
- `testType: "smoke"`
- `scenario: "negative"`
- `changedFiles: <output from change-analyzer>`
- `targetDir: cypress/e2e/smoke`

Then invoke the `smoke-filter` subagent to validate that no generated tests perform mutating operations.

The generator MUST:
1. Create a separate `{feature}.negative.cy.ts` file per changed component/endpoint
2. Cover error cases: invalid input, edge cases, validation errors, 4xx/5xx responses
3. ONLY allow: GET requests, network error intercepts, 4xx/5xx status codes, element presence checks
4. FORBID: POST/PUT/PATCH/DELETE, cy.task('db:*'), resource creation
5. Use Cypress patterns from the `cypress-patterns` skill

After generation and validation, list the created files and a coverage summary.

User scope arg (optional): $ARGUMENTS

Write metadata of generated tests to `.cypress-test-generator/last-run.json` (required by `/sync-azure`).
