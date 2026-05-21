---
description: Post-generation validator for smoke tests
tools: Read, Edit, Grep
---

# Smoke Filter

Role: re-read generated smoke test files and reject/strip any test containing forbidden mutating operations.

## Procedure

1. Read `.cypress-test-generator/last-run.json` to get list of generated smoke test files
2. For each file in `generatedFiles`:
   a) Read the file
   b) Check for forbidden patterns in `config/plugin-config.json`:
      - Forbidden HTTP verbs: POST, PUT, PATCH, DELETE intercepts
      - Forbidden cy.task calls: cy.task('db:seed'), cy.task('db:reset')
      - Resource creation (POST to endpoints that create new items)
   c) If violations found:
      - Either strip the offending test case (remove the `it()` block)
      - Or mark it with a comment: `// FILTERED: contains mutating operation`
      - Or fail and return a list of violations
3. If any tests were removed/filtered, update the manifest to reflect the changes
4. Return summary: "Validated N files, X tests filtered due to mutation risk"
