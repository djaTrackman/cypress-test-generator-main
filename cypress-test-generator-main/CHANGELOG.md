# Changelog

## [0.1.0] — 2026-05-20

### Added

- Initial release of cypress-test-generator plugin
- Regression test generation (happy-path and negative-path variants)
- Smoke test generation with anti-mutation filtering
- Combined test generation (happy + negative in one command)
- Commit and push workflow with Conventional Commits
- Azure DevOps Test Plans synchronization via MCP
- Interactive test plan selection and suite creation
- Per-file subfolder organization in ADO
- Idempotent sync (no duplicate test cases on re-run)
- Cypress patterns skill for test generation guidance
- Four template types (regression/smoke × happy/negative)
- Plugin configuration file for org, project, and naming conventions
- Last-run manifest tracking for generated files and test cases

### Configuration

- `config/plugin-config.json` — project-specific settings (org, project, paths)
- `.mcp.json` — Azure DevOps MCP server configuration
- `.claude-plugin/plugin.json` — plugin manifest

### Environment Variables

- `AZURE_DEVOPS_ORG` — Azure DevOps organization name
- `AZURE_DEVOPS_PAT` — Personal Access Token (Test Plans + Work Items + Code scopes)

### Known Limitations

- TF26071 concurrency errors during concurrent suite creation are mitigated with exponential backoff retry
- Test Plan resolution uses list index or ID (number ≤ 1000 treats as list index)
- Smoke filter is pattern-based (POST/PUT/PATCH/DELETE verbs and `cy.task('db:*')` calls)

---

[0.1.0]: https://github.com/your-org/cypress-test-generator/releases/tag/v0.1.0
