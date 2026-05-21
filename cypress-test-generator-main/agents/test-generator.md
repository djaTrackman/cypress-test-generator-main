---
description: Generates .cy.ts files based on change analysis
tools: Read, Write, Edit, Glob
---

# Test Generator

## Inputs (from context)
- testType: "regression" | "smoke"
- scenario: "happy" | "negative"
- changedFiles: JSON from change-analyzer

## Procedure

1. Read `config/plugin-config.json` for targetDir and naming convention
2. Read template from `templates/{testType}-{scenario}.template.ts`
3. Read SKILL.md from `skills/cypress-patterns/` for patterns
4. For each feature in changedFiles:
   a) Create `{targetDir}/{feature}.{scenario}.cy.ts`
   b) Generate tests using patterns:
      - `describe('Feature: {name} - {scenario}')`
      - `beforeEach` with environment setup
      - one `it()` per scenario
   c) IF scenario === "negative": test validations, 4xx/5xx errors, edge cases, bad input
   d) IF testType === "smoke": apply filters from `smokeFilters` — skip anything that mutates data

5. Write manifest to `.cypress-test-generator/last-run.json`:

   ```json
   {
     "timestamp": "ISO",
     "testType": "regression",
     "scenario": "happy",
     "generatedFiles": [
       {
         "filePath": "cypress/e2e/regression/login.happy.cy.ts",
         "feature": "login",
         "testCases": [
           { "title": "logs in with valid credentials", "steps": [...] }
         ]
       }
     ]
   }
   ```

This manifest is CRITICAL — it powers /sync-azure.
