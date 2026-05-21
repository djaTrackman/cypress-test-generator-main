# Cypress Test Generator Plugin — Implementation Plan

A Claude Code plugin that auto-generates Cypress tests from branch changes and syncs them to Azure DevOps Test Plans. Modeled on the `cypress-review` plugin pattern, extended with test generation and ADO integration via MCP.

---

## 1. Architecture overview

The plugin is a Claude Code Plugin (Anthropic spec) installed in VS Code through the Claude Code extension. It exposes slash commands that orchestrate subagents to:

1. **Analyze** branch changes (`git diff main...HEAD`)
2. **Generate** Cypress test files (`.cy.ts`)
3. **Commit and push** the new tests
4. **Sync** the tests to Azure DevOps Test Plans via the ADO MCP server

### Workflow phases

**Phase 1 — Analysis and generation**
User picks a command: `/regression:happy`, `/regression:negative`, `/smoke:happy`, `/smoke:negative`, `/regression:all`, or `/smoke:all`. The plugin runs `git diff main...HEAD`, identifies testable changes in source files, and generates Cypress test files in `cypress/e2e/{regression|smoke}/`. For smoke variants, an anti-mutation filter excludes any test that performs POST/PUT/PATCH/DELETE or destructive `cy.task` calls.

**Phase 2 — Review and commit**
`/cypress-tests:commit-and-push` stages only the generated files (read from the run manifest), builds a Conventional Commits message, and pushes to the remote. If the `cypress-review` plugin is installed, it suggests `/cypress-review:check` first.

**Phase 3 — Azure DevOps synchronization**
`/cypress-tests:sync-azure` walks the user through four interactive steps: list test plans, pick one (by ID or list number), route to the correct root folder (`Regression Tests` or `Smoke Tests`) based on the command used in Phase 1, then create per-file subfolders (creating them if they don't exist) and populate them with new test cases.

---

## 2. Plugin directory structure

```
cypress-test-generator/
├── .claude-plugin/
│   ├── plugin.json                 # plugin manifest
│   └── marketplace.json            # only if publishing as a marketplace
├── commands/                       # slash commands (user-facing layer)
│   ├── regression/
│   │   ├── happy.md                # /cypress-tests:regression:happy
│   │   ├── negative.md             # /cypress-tests:regression:negative
│   │   └── all.md                  # /cypress-tests:regression:all
│   ├── smoke/
│   │   ├── happy.md
│   │   ├── negative.md
│   │   └── all.md
│   ├── commit-and-push.md          # commits and pushes to remote
│   └── sync-azure.md               # syncs to ADO Test Plans
├── agents/                         # subagents (heavy logic)
│   ├── change-analyzer.md          # parses git diff, extracts what to test
│   ├── test-generator.md           # creates the .cy.ts files
│   ├── smoke-filter.md             # anti-mutation validator for smoke tests
│   └── azure-sync-agent.md         # owns the ADO MCP interaction
├── skills/
│   └── cypress-patterns/
│       └── SKILL.md                # Cypress best-practice patterns
├── hooks/
│   └── hooks.json                  # optional: pre-commit hook
├── .mcp.json                       # Azure DevOps MCP server config
├── templates/
│   ├── regression-happy.template.ts
│   ├── regression-negative.template.ts
│   ├── smoke-happy.template.ts
│   └── smoke-negative.template.ts
├── config/
│   └── plugin-config.json          # path mappings, naming conventions
├── README.md
└── CHANGELOG.md
```

**Critical rule from the Claude Code spec:** only `plugin.json` goes inside `.claude-plugin/`. Every other directory (`commands/`, `agents/`, `skills/`, `hooks/`) lives at the plugin root.

---

## 3. Step-by-step build

### Step 1 — Repository and manifest

Create the folder and initialize git:

```bash
mkdir cypress-test-generator && cd cypress-test-generator
git init
```

Create `.claude-plugin/plugin.json`:

```json
{
  "name": "cypress-test-generator",
  "version": "0.1.0",
  "description": "Auto-generates Cypress regression/smoke tests from branch diff and syncs them with Azure DevOps Test Plans",
  "author": { "name": "Your name" },
  "repository": "https://github.com/your-org/cypress-test-generator",
  "license": "MIT"
}
```

Create `.mcp.json` with the Azure DevOps MCP server configuration:

```json
{
  "mcpServers": {
    "azure-devops": {
      "command": "npx",
      "args": ["-y", "@azure-devops/mcp", "${AZURE_DEVOPS_ORG}"],
      "env": { "AZURE_DEVOPS_PAT": "${AZURE_DEVOPS_PAT}" }
    }
  }
}
```

### Step 2 — Project config (`config/plugin-config.json`)

This file is the plugin's contract with the host repo. The user adjusts it once per project:

```json
{
  "azureDevOps": {
    "organization": "your-org",
    "project": "your-project",
    "defaultTestPlanId": null,
    "rootSuites": {
      "regression": "Regression Tests",
      "smoke": "Smoke Tests"
    }
  },
  "cypress": {
    "testsRoot": "cypress/e2e",
    "regressionDir": "cypress/e2e/regression",
    "smokeDir": "cypress/e2e/smoke",
    "namingConvention": "{feature}.{type}.cy.ts"
  },
  "git": {
    "baseBranch": "main",
    "commitPrefix": "test(cypress):"
  },
  "smokeFilters": {
    "forbiddenIntercepts": ["POST", "PUT", "PATCH", "DELETE"],
    "forbiddenCommands": ["cy.task('db:seed')", "cy.task('db:reset')"]
  }
}
```

### Step 3 — Commands (interface layer)

Each command is a thin wrapper that delegates to a subagent. Example `commands/regression/happy.md`:

```markdown
---
description: Generates regression happy-path Cypress tests from the latest branch changes
argument-hint: [optional file path or glob]
allowed-tools: Bash(git diff:*), Bash(git log:*), Bash(git status:*), Read, Write, Edit, Task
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
```

The other five generation commands follow the same shape — only `testType` (`regression` / `smoke`) and `scenario` (`happy` / `negative`) differ. The `:all` commands call the generator twice (happy + negative).

### Step 4 — Subagents (heavy logic)

**`agents/change-analyzer.md`** — parses the diff and classifies changes:

```markdown
---
description: Parses git diff and extracts a list of testable features
tools: Bash, Read, Grep, Glob
---

Role: identify everything in the current branch changes that should be covered by Cypress tests.

Procedure:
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
```

**`agents/test-generator.md`** — creates the files:

```markdown
---
description: Generates .cy.ts files based on change analysis
tools: Read, Write, Edit, Glob
---

Inputs (from context):
- testType: "regression" | "smoke"
- scenario: "happy" | "negative"
- changedFiles: JSON from change-analyzer

Procedure:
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

This manifest is CRITICAL — it powers /sync-azure.
```

**`agents/smoke-filter.md`** — post-generation validator. Re-reads files and rejects/strips any test containing forbidden mutating operations.

### Step 5 — Commit and push

**`commands/commit-and-push.md`**:

```markdown
---
description: Commits the generated tests and pushes to remote
allowed-tools: Bash(git:*), Read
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
```

### Step 6 — Azure DevOps sync (the hardest piece)

**`commands/sync-azure.md`** — interactive flow:

```markdown
---
description: Syncs generated tests to Azure DevOps Test Plans
allowed-tools: Read, mcp__azure-devops__*
---

# Azure DevOps Test Plans sync

Read `.cypress-test-generator/last-run.json` — if missing, abort with: "generate tests first".

Invoke the `azure-sync-agent` subagent, passing the full manifest.
```

**`agents/azure-sync-agent.md`** — the heart of the ADO integration:

```markdown
---
description: Owns the full sync workflow with Azure DevOps
tools: mcp__azure-devops__*, Read, Bash
---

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
```

### Step 7 — Cypress patterns skill (`skills/cypress-patterns/SKILL.md`)

```markdown
---
description: Cypress best-practice patterns — use whenever generating tests
---

# Cypress patterns for the test generator

## Selectors
- ALWAYS use `data-cy="..."` — never `id`, CSS classes, or XPath
- Fallback: `data-testid` if `data-cy` is unavailable

## File structure
describe('Feature: <name>', () => {
  beforeEach(() => {
    cy.visit('/<page>')
    // intercepts
  })

  context('<scenario>', () => {
    it('<verb> <expected behaviour>', () => { ... })
  })
})

## Smoke tests — allowed
- GET requests
- Element visibility checks
- Navigation
- Reading form state (without submitting to destructive endpoints)

## Smoke tests — forbidden
- POST/PUT/PATCH/DELETE that mutate persistent state
- cy.task('db:*')
- Creating new resources (unless on an isolated tenant)

## Negative test patterns
- Invalid input (empty, too long, wrong format)
- Network errors (cy.intercept with statusCode 4xx/5xx)
- Race conditions
- Authorization errors

## Convention: one file = one feature, one it() = one scenario
```

### Step 8 — Templates

Four files in `templates/` with placeholders `{{FEATURE_NAME}}`, `{{TEST_CASES}}` that the generator fills. Example `templates/regression-happy.template.ts`:

```typescript
/// <reference types="cypress" />

describe('Feature: {{FEATURE_NAME}} — Regression Happy Path', () => {
  beforeEach(() => {
    {{BEFORE_EACH_SETUP}}
  })

  {{TEST_CASES}}
})
```

### Step 9 — VS Code installation

Install the **Claude Code** extension in VS Code (from the marketplace).

In the VS Code terminal (or via the Claude Code CLI):

```bash
# Dev mode — test locally:
claude --plugin-dir ./cypress-test-generator

# Or install as a project plugin:
mkdir -p .claude/plugins
cp -r cypress-test-generator .claude/plugins/
```

Set environment variables for MCP (in `.env` or VS Code `settings.json`):

```
AZURE_DEVOPS_ORG=your-organization
AZURE_DEVOPS_PAT=<token with: Test Plans Read & Write, Work Items Read & Write>
```

In Claude Code, run `/reload-plugins` to load the plugin, then `/plugin` to see the available commands.

### Step 10 — Test and iterate

Recommended test loop:

1. Create a test branch in an existing Cypress project
2. Make a realistic change (new component + endpoint)
3. Run `/cypress-tests:regression:happy` — sanity-check the generated tests
4. Run `/cypress-tests:smoke:happy` — verify the anti-mutation filter
5. Run `/cypress-tests:commit-and-push`
6. Run `/cypress-tests:sync-azure` — walk through the full ADO interaction

---

## 4. Key risks and mitigations

1. **Test suite hierarchy in ADO MCP** — there's a known limitation in `microsoft/azure-devops-mcp` (issue #371) around creating folder structures. Plugin must use `suiteType: 2` (static suite) and handle TF26071 retries with exponential backoff. This logic lives explicitly in `azure-sync-agent.md`.

2. **PAT permissions** — the Personal Access Token must include: Test Plans (Read & Write), Work Items (Read & Write), Code (Read). Without these, MCP calls fail.

3. **Smoke filter reliability** — detecting a "mutating" test reliably is the hardest part. Use a two-layer strategy: (a) the generator gets explicit instructions to avoid mutations, (b) the post-validator `smoke-filter` re-reads the generated files and strips tests matching `forbiddenIntercepts` / `forbiddenCommands`.

4. **Idempotent sync** — a second `/sync-azure` run must not duplicate test cases. The plugin saves the `feature → suiteId → testCaseIds` mapping in `last-run.json` and checks existing entries before creating new ones.

5. **MCP tool naming** — the plugin's `.mcp.json` registers the server as `azure-devops`, so tool names in Claude Code become `mcp__azure-devops__testplan_list_test_plans` etc. Make sure subagent prompts use the prefixed form.

---

## 5. Post-MVP roadmap

- Pre-commit hook that runs `cypress-review:check` automatically before `commit-and-push`
- `/cypress-tests:dry-run` — preview what would be generated without writing files
- Link generated test cases to ADO User Stories from the PR (via `Microsoft.VSTS.Common.TestedBy-Reverse`)
- Support for Cypress component testing — separate `cypress/component` target
- Markdown report generator — summary of what was pushed to ADO, ready to paste into PR description
