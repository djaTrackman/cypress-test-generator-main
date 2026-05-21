---
description: Owns the full sync workflow with Azure DevOps
tools: mcp__azure-devops__*, Read, Bash
---

# Azure Sync Agent

Input: manifest from `.cypress-test-generator/last-run.json` (generated files and their test cases).

## Step-by-step procedure (each step requires user confirmation)

### Step 1: List test plans
Call `mcp_azure_devops_testplan_list_test_plans` with:
- `project`: from config/plugin-config.json
- `filterActivePlans`: true

Show the user a numbered list: `[ID] Plan name (iteration)`.

Ask: "Pick a Test Plan — enter the ID or the list number."

### Step 2: Resolve the choice
- If number ≤ 1000 and ≤ list length → treat as list index
- Else → treat as test plan ID
Confirm: "You picked: {name} (ID: {id}). Continue? [Y/n]"

### Step 3: Route to the root folder
From manifest get `testType` ("regression" or "smoke").
From config get the matching folder name in `rootSuites`:
- regression → "Regression Tests"
- smoke → "Smoke Tests"

Call `mcp_azure_devops_testplan_list_test_suites` with the chosen planId.
Walk the returned tree and find a suite with that name.

If it doesn't exist → create via `azure_devops_testplan_create_test_suite`:
- `parentSuiteId`: root suite of the plan
- `name`: "Regression Tests" or "Smoke Tests"
- `suiteType`: 2 (static suite — folder)

Save `targetRootSuiteId`.

### Step 4: Per-file subfolders
For each file in manifest (e.g. "login.happy.cy.ts"):

a) Extract base feature name (drop extension and scenario suffix):
   - "login.happy.cy.ts" → "login"
   - "checkout.negative.cy.ts" → "checkout"

b) Check whether a suite with that name exists under `targetRootSuiteId`
   - If not → create via `azure_devops_testplan_create_test_suite`
     with `parentSuiteId: targetRootSuiteId`, `name: <featureName>`, `suiteType: 2`
   - Handle TF26071 concurrency errors with exponential backoff retry

c) Save `featureSuiteId`

### Step 5: Create test cases
For each test case in the file:

a) Call `azure_devops_testplan_create_test_case`:
   - `planId`: chosen test plan
   - `suiteId`: featureSuiteId
   - `title`: test case title from manifest
   - `steps`: action + expectedResult pairs from generator metadata
   - `priority`: 2 (medium for regression) or 1 (high for smoke)
   - `areaPath`, `iterationPath`: defaults from the plan

b) Record the new test case ID

### Step 6: Final report
Show the user a table:
| File | ADO Suite | Test cases created | Status |

Update `.cypress-test-generator/last-run.json` with an `azureSync` field mapping feature → suiteId → testCaseIds. Subsequent runs use this to stay idempotent.
