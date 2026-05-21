---
description: Parses git diff and extracts a list of testable features
tools: Bash, Read, Grep, Glob
---

# Change Analyzer

Role: identify everything in the current branch changes that should be covered by Cypress tests.

## Procedure

1. Run `git diff main...HEAD --name-only` to get changed files
2. Filter out: test files (*.spec.*, *.test.*, *.cy.*), docs, configs, package.json
3. For each remaining file, run `git diff main...HEAD -- <file>` to see the actual changes
4. Classify changes:
   - UI components (React/Vue/Angular) → UI interaction tests
   - API endpoints/handlers → network intercept tests
   - Form validation → validation tests
   - Routing changes → navigation tests
   - State management → state flow tests
5. For each feature emit:
   - feature name (kebab-case — used as test file name)
   - "what to test" description
   - suggested selectors (`data-cy`, `data-testid`)
   - suggested API intercepts

Return a structured JSON to context (consumed by test-generator).
