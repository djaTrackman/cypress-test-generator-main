# Cypress Test Generator Plugin

A Claude Code plugin that auto-generates Cypress tests from branch changes and syncs them to Azure DevOps Test Plans.

## Features

- **Auto-generates Cypress tests** from branch diff (main...HEAD)
- **Regression & Smoke variants** — happy-path and negative-path scenarios
- **Azure DevOps sync** — creates test cases in Test Plans with full hierarchy
- **Anti-mutation filter** — ensures smoke tests only perform read operations
- **Conventional commits** — auto-generates commit messages
- **Idempotent** — subsequent runs don't duplicate test cases in ADO

## Installation

### Local development (--plugin-dir)

```bash
claude --plugin-dir ./cypress-test-generator
```

### Project plugin installation

```bash
mkdir -p .claude/plugins
cp -r cypress-test-generator .claude/plugins/
```

### Environment variables

Set these before first use:

```bash
AZURE_DEVOPS_ORG=your-organization
AZURE_DEVOPS_PAT=<token with: Test Plans (Read & Write), Work Items (Read & Write), Code (Read)>
```

You can set them in:
- `.env` file in your project root
- VS Code `settings.json`
- System environment variables

## Configuration

Edit `config/plugin-config.json` once per project:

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

## Usage

### Phase 1: Generate Tests

Choose one of:
- `/cypress-tests:regression:happy` — happy-path regression tests
- `/cypress-tests:regression:negative` — negative-path regression tests
- `/cypress-tests:regression:all` — both happy + negative
- `/cypress-tests:smoke:happy` — happy-path smoke tests
- `/cypress-tests:smoke:negative` — negative-path smoke tests
- `/cypress-tests:smoke:all` — both happy + negative

The generator analyzes `git diff main...HEAD`, identifies testable changes, and creates `.cy.ts` files in `cypress/e2e/{regression|smoke}/`.

### Phase 2: Review and Commit

```bash
/cypress-tests:commit-and-push
```

Stages only the generated files, builds a Conventional Commits message, and pushes to remote.

If you have the `cypress-review` plugin installed, it suggests running `/cypress-review:check` first.

### Phase 3: Sync to Azure DevOps

```bash
/cypress-tests:sync-azure
```

Interactive workflow:
1. List active Test Plans
2. Pick one (by ID or list number)
3. Route to the correct root folder (Regression or Smoke Tests)
4. Create per-file subfolders
5. Populate with test cases

## Architecture

- **Commands** (`commands/`) — user-facing slash commands
- **Agents** (`agents/`) — subagents that handle heavy logic
  - `change-analyzer` — parses git diff
  - `test-generator` — creates .cy.ts files
  - `smoke-filter` — validates non-mutating operations
  - `azure-sync-agent` — manages ADO MCP interaction
- **Skills** (`skills/cypress-patterns/`) — Cypress best-practice patterns
- **Templates** (`templates/`) — test file templates with placeholders
- **Config** (`config/plugin-config.json`) — per-project settings
- **MCP** (`.mcp.json`) — Azure DevOps server configuration

## Test Data

Generated tests use `.cypress-test-generator/last-run.json` as a manifest:
- Tracks generated files and test cases
- Powers idempotent sync to ADO
- Updated after each generation and sync

## Troubleshooting

### "generate tests first"
Run one of the generation commands (`/cypress-tests:regression:happy`, etc.) before sync.

### PAT permissions error
Ensure your Personal Access Token includes:
- Test Plans (Read & Write)
- Work Items (Read & Write)
- Code (Read)

### TF26071 concurrency errors during sync
The plugin automatically retries with exponential backoff when creating test suites in parallel.

### Smoke tests flagged as mutating
The `smoke-filter` agent strips any test that:
- Performs POST/PUT/PATCH/DELETE
- Calls `cy.task('db:seed')`, `cy.task('db:reset')`
- Creates new resources

Review the filtered tests and re-run generation if needed.

## Contributing

See [CHANGELOG.md](CHANGELOG.md) for version history.

## License

MIT
