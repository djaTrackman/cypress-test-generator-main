---
description: Syncs generated tests to Azure DevOps Test Plans
allowed-tools: Read, mcp__azure-devops__*, Agent
---

# Azure DevOps Test Plans sync

Read `.cypress-test-generator/last-run.json` — if missing, abort with: "generate tests first".

Invoke the `azure-sync-agent` subagent, passing the full manifest.
