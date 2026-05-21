# Cypress Test Generator — Installation and Configuration Guide

**Status:** 🔒 Private — Draft for QA Team

**Version:** 0.1.0  
**Date:** 2026-05-20  
**Authors:** QA Automation Team

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Step 1: Install Claude Code](#step-1-install-claude-code)
3. [Step 2: Download the Plugin](#step-2-download-the-plugin)
4. [Step 3: Configure Azure DevOps](#step-3-configure-azure-devops)
5. [Step 4: Configure the Plugin](#step-4-configure-the-plugin)
6. [Step 5: Load the Plugin](#step-5-load-the-plugin)
7. [First Test Run](#first-test-run)
8. [User Guide](#user-guide)
9. [Troubleshooting](#troubleshooting)
10. [FAQ](#faq)

---

## Prerequisites

Before installation, ensure you have:

### Software
- **Git** — [download from git-scm.com](https://git-scm.com/download/win)
- **VS Code** — [download from microsoft.com](https://code.visualstudio.com/)
- **Claude Code extension** — install from VS Code Marketplace
- **Node.js** (optional but recommended) — v16+ — [nodejs.org](https://nodejs.org/)

### Accounts and Access
- **GitHub account** — to clone the plugin repository
- **Azure DevOps account** — access to Test Plans
- **Personal Access Token (PAT)** from Azure DevOps — will be generated in Step 3

### Cypress Project
- Existing Cypress project with source code on the `main` branch
- `cypress/e2e/` directory for tests

---

## Step 1: Install Claude Code

### 1.1 Install VS Code (if you don't have it)
1. Go to https://code.visualstudio.com/
2. Download the Windows version
3. Run the installer and follow instructions

### 1.2 Install Claude Code extension
1. Open VS Code
2. Press `Ctrl+Shift+X` (Extensions tab)
3. Search for **"Claude Code"**
4. Click "Install" for the extension by Anthropic

**Verify installation:**
- A Claude Code window should appear in VS Code (usually on the right side)
- You can also press `Ctrl+Shift+C` to open Claude Code

---

## Step 2: Download the Plugin

### 2.1 Prepare your working directory
1. Open Terminal (PowerShell or Command Prompt)
2. Navigate to your Cypress project:
   ```bash
   cd C:\path\to\your\cypress-project
   ```
3. Create a plugins directory (if you don't have one):
   ```bash
   mkdir -p .claude/plugins
   ```

### 2.2 Clone the plugin repository
```bash
git clone https://github.com/dawjaz/cypress-test-generator.git .claude/plugins/cypress-test-generator
```

If you get "Repository not found" error:
- Verify you have access to the repo (it might be private)
- Contact the repository administrator

### 2.3 Verify the download
Check that the `cypress-test-generator` directory exists:
```bash
ls -la .claude/plugins/cypress-test-generator
```

You should see files like:
```
config/
commands/
agents/
templates/
.claude-plugin/
README.md
```

---

## Step 3: Configure Azure DevOps

### 3.1 Generate a Personal Access Token (PAT)

**⚠️ Important: PAT is your authentication. NEVER share it with anyone!**

1. Log in to Azure DevOps: https://dev.azure.com
2. Click your profile icon (top right corner)
3. Select **"Personal access tokens"**
4. Click **"New Token"**
5. Fill in the form:
   - **Name:** `cypress-test-generator`
   - **Organization:** Select your organization
   - **Expiration:** 90 days (or according to your security policy)
   - **Scopes:** Check the following:
     - ✅ `Test Management` → `Read & Write`
     - ✅ `Work Item Tracking` → `Read & Write`
     - ✅ `Code` → `Read`
6. Click **"Create"**
7. **Copy the token** — it will appear only once!

**Save the token in a secure location** (password manager, NOT plain text files!)

### 3.2 Verify Test Plans access
1. Go to Azure DevOps → Your project
2. In the left menu, select **"Test Plans"**
3. You should see a list of test plans
4. If you see "No access" — contact your administrator

---

## Step 4: Configure the Plugin

### 4.1 Edit the configuration file
1. In VS Code, open:
   ```
   .claude/plugins/cypress-test-generator/config/plugin-config.json
   ```

2. Edit the following fields:

**Before:**
```json
{
  "azureDevOps": {
    "organization": "your-org",
    "project": "your-project",
    ...
  }
}
```

**After (example):**
```json
{
  "azureDevOps": {
    "organization": "trackman",
    "project": "QA",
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

**Field meanings:**
- `organization` — Your Azure DevOps organization name (from URL: dev.azure.com/`ORGANIZATION`)
- `project` — Your Azure DevOps project name
- `regressionDir`, `smokeDir` — directories where generated tests will be placed
- `baseBranch` — base branch for `git diff` (usually `main`)

3. **Save the file** (Ctrl+S)

### 4.2 Set environment variables

Open a terminal and set the variables (active only in this window):

**On Windows PowerShell:**
```powershell
$env:AZURE_DEVOPS_ORG = "trackman"
$env:AZURE_DEVOPS_PAT = "your_token_here"
```

**On Windows Command Prompt:**
```cmd
set AZURE_DEVOPS_ORG=trackman
set AZURE_DEVOPS_PAT=your_token_here
```

**To make variables permanent (for all sessions):**
1. Open Settings → System → Environment Variables
2. Click "Edit the system environment variables"
3. Click "Environment Variables..."
4. In the "User variables" section, click "New"
5. Add two variables:
   - `AZURE_DEVOPS_ORG` = `trackman`
   - `AZURE_DEVOPS_PAT` = `your_token`
6. Click OK and **restart VS Code**

⚠️ **Security:** Never commit `.env` files with tokens to Git!

---

## Step 5: Load the Plugin

### 5.1 Open your Cypress project in VS Code
```bash
cd C:\path\to\your\cypress-project
code .
```

### 5.2 Load the plugin
1. In Claude Code, type:
   ```
   /reload-plugins
   ```
2. Wait 2-3 seconds for loading
3. You should see a message listing available commands:
   ```
   Plugins reloaded. Available commands:
   - /cypress-tests:regression:happy
   - /cypress-tests:regression:negative
   - /cypress-tests:regression:all
   - /cypress-tests:smoke:happy
   - /cypress-tests:smoke:negative
   - /cypress-tests:smoke:all
   - /cypress-tests:commit-and-push
   - /cypress-tests:sync-azure
   ```

### 5.3 Verify the plugin is loaded
Type in Claude Code:
```
/plugin
```

You should see a list of available commands from the plugin.

---

## First Test Run

### 5.1 Create a test branch
```bash
git checkout -b test/test-generator-setup
```

### 5.2 Make a small code change
For example, add a new component or modify an existing one. Important: `git diff main...HEAD` should show a change.

Check what changed:
```bash
git diff main...HEAD --stat
```

### 5.3 Run the test generator
In Claude Code, type:
```
/cypress-tests:regression:happy
```

**Wait** — the agent will analyze changes and generate tests. This may take 30-60 seconds.

**You should see:**
- List of analyzed files
- Number of generated tests
- Paths to new files (e.g., `cypress/e2e/regression/login.happy.cy.ts`)

### 5.4 Check the generated tests
Navigate to `cypress/e2e/regression/` and open the newly created files. You should see Cypress tests with descriptive names.

### 5.5 Commit and push
```
/cypress-tests:commit-and-push
```

The plugin will:
1. Check if the `cypress-review` plugin is installed (optional)
2. Stage only the generated test files
3. Create a commit with a description
4. Push to the branch

---

## User Guide

### Available Commands

| Command | Purpose | Result |
|---------|---------|--------|
| `/cypress-tests:regression:happy` | Happy-path regression tests | `*.happy.cy.ts` files in `cypress/e2e/regression/` |
| `/cypress-tests:regression:negative` | Error and edge case tests | `*.negative.cy.ts` files in `cypress/e2e/regression/` |
| `/cypress-tests:regression:all` | Both regression test types | Happy + negative |
| `/cypress-tests:smoke:happy` | Happy-path smoke tests (non-mutating) | `*.happy.cy.ts` files in `cypress/e2e/smoke/` |
| `/cypress-tests:smoke:negative` | Negative-path smoke tests (non-mutating) | `*.negative.cy.ts` files in `cypress/e2e/smoke/` |
| `/cypress-tests:smoke:all` | Both smoke test types | Happy + negative |
| `/cypress-tests:commit-and-push` | Commit and push tests | Push to `origin HEAD` |
| `/cypress-tests:sync-azure` | Sync to Azure Test Plans | Tests in ADO |

### Typical Workflow

**Scenario: You're adding a new feature and want to generate tests**

1. Create a new branch:
   ```bash
   git checkout -b feature/new-login-form
   ```

2. Add code and make changes:
   ```bash
   # Edit files...
   git add .
   git commit -m "feat: add new login form"
   ```

3. Generate regression happy-path tests:
   ```
   /cypress-tests:regression:happy
   ```

4. Generate negative-path tests:
   ```
   /cypress-tests:regression:negative
   ```

5. Review the generated tests in the editor

6. Generate smoke tests (optional):
   ```
   /cypress-tests:smoke:happy
   ```

7. Commit and push everything:
   ```
   /cypress-tests:commit-and-push
   ```

8. Sync to Azure Test Plans:
   ```
   /cypress-tests:sync-azure
   ```
   - Select a Test Plan
   - Confirm the folder (Regression Tests / Smoke Tests)
   - Wait for synchronization

9. Create a Pull Request on GitHub/Azure DevOps

---

## Troubleshooting

### ❌ "Plugin not found" or "/cypress-tests commands not available"

**Cause:** Plugin was not loaded.

**Solution:**
1. Ensure the plugin is in `.claude/plugins/cypress-test-generator/`
2. Verify that `.claude-plugin/plugin.json` file exists
3. In Claude Code, type:
   ```
   /reload-plugins
   ```
4. Wait 3 seconds and try again

### ❌ "Repository not found" (Azure DevOps)

**Cause:** Wrong token or no access to the project.

**Solution:**
1. Check if environment variables are set:
   ```powershell
   $env:AZURE_DEVOPS_ORG
   $env:AZURE_DEVOPS_PAT
   ```
2. If nothing appears — set them again (see: Step 4.2)
3. Verify your PAT is valid — tokens can expire
4. Verify your PAT has permissions for Test Plans:
   - https://dev.azure.com → Personal access tokens → Your token → Edit
   - Ensure `Test Management` has `Read & Write`

### ❌ "generate tests first" (when using sync-azure)

**Cause:** `.cypress-test-generator/last-run.json` file is missing.

**Solution:**
1. First, run one of the generators:
   ```
   /cypress-tests:regression:happy
   ```
2. Wait until it finishes
3. Then try syncing:
   ```
   /cypress-tests:sync-azure
   ```

### ❌ "No changes detected" (generator didn't generate anything)

**Cause:** `git diff main...HEAD` doesn't show changes in source files.

**Solution:**
1. Verify you're on a branch ahead of main:
   ```bash
   git log main...HEAD --oneline
   ```
   You should see at least one commit.

2. Check if you changed source files (not just tests):
   ```bash
   git diff main...HEAD --name-only
   ```
   You should see `.ts`, `.tsx`, `.js` files, but NOT `*.cy.ts` or `*.spec.ts`

3. If your main branch is called `develop` instead of `main`:
   ```bash
   git diff develop...HEAD
   ```
   And edit `config/plugin-config.json`:
   ```json
   "git": {
     "baseBranch": "develop"
   }
   ```

### ❌ "TF26071" error (when using sync-azure)

**Cause:** Concurrent requests to create folders in Azure DevOps.

**Solution:** 
- It's automatic — the plugin retries with exponential backoff
- Wait longer (may take several minutes)
- If the error persists — try again in 5 minutes

### ❌ "Smoke filter removed tests"

**Cause:** Generator created tests that mutate data (POST, PUT, PATCH, DELETE).

**Solution:**
- This is normal for smoke tests — they are filtered after generation
- Check the report to see which tests were removed
- If removed tests are important — generate them as regression tests instead

### ❌ Error: "fatal: reference is not a tree"

**Cause:** `main` branch doesn't exist in your local repo.

**Solution:**
```bash
git fetch origin
git branch -a
```

If `main` exists on the remote:
```bash
git checkout --track origin/main
```

---

## FAQ

### Q: Can I generate tests without pushing to GitHub?
**A:** Yes, but you need to be on a branch different from `main`. The generator analyzes `git diff main...HEAD`. If you're on the main branch — there's nothing to generate.

### Q: Can I change the output directory for tests?
**A:** Yes, edit `config/plugin-config.json`:
```json
"cypress": {
  "regressionDir": "cypress/e2e/my-tests/regression",
  "smokeDir": "cypress/e2e/my-tests/smoke"
}
```

### Q: Are tests automatically executed?
**A:** No. The generator only creates files. To run them:
```bash
npx cypress run --spec "cypress/e2e/regression/*.cy.ts"
```

### Q: Can I interrupt the generator mid-run?
**A:** No, always wait for it to finish. If it hangs — press `Ctrl+C` in Claude Code.

### Q: What are the generator's limits?
**A:** No hard limits, but:
- For >50 changes: may take 5+ minutes
- For >200 changes: we recommend splitting into smaller PRs

### Q: Can I generate tests without syncing to Azure?
**A:** Yes. Skip the `/cypress-tests:sync-azure` step and just commit tests to Git.

### Q: Where can I find the sync history?
**A:** Check the file:
```
.cypress-test-generator/last-run.json
```
It contains details about all generated tests and their mapping to ADO.

### Q: Can I use the plugin offline?
**A:** No, Azure DevOps requires an internet connection.

### Q: Who can use the plugin?
**A:** Anyone with access to:
- Azure DevOps (Test Plans)
- `main` branch in Git
- Claude Code (requires Anthropic account)

---

## Support

### If something doesn't work:

1. **Check Troubleshooting** (above)
2. **Check FAQ** (above)
3. **Read logs:** Claude Code → Chat → Scroll down for error details
4. **Contact:** Reach out to the QA Automation Team

### When reporting an issue, provide:
- The command you ran
- The full error message
- Output of `git diff main...HEAD --stat`
- VS Code version (`Help → About`)
- Claude Code version (latest/older?)

---

## Change Log

| Version | Date | Change |
|---------|------|--------|
| 0.1.0 | 2026-05-20 | Initial release |

---

**Last Updated:** 2026-05-20  
**Status:** 🔒 Private Draft
