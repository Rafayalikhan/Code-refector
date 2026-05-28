# 🤖 AI AGENT RULES & COLLABORATION CHARTER

This document establishes the binding governance rules for all AI agents, LLMs, and automated refactoring tools operating within the `BR_Backend_server` repository. These rules ensure that all changes are safe, incremental, contract-preserving, and secure.

---

## 1. Core Collaboration Principles

### 1.1 Concurrency & Scope Limits
*   **Domain Isolation**: Never modify more than one domain or major feature (e.g., Articles vs. Jobs) at the same time. Complete and test one domain fully before moving to another.
*   **Incremental Edits**: Never attempt to rewrite or refactor entire massive files (like `postController.js`) in a single pass. Always extract functions or small classes step-by-step.
*   **Prefer Extraction Over Rewriting**: Instead of modifying complex inline code, extract it into a small service/helper function first, verify it with tests, and then plug it back in.

### 1.2 Backups & API Preservation
*   **Local Backups**: Always keep a backup of files or git branches before starting a large-scale refactor.
*   **Contract Preservation**: Always preserve existing API endpoints, request bodies, response formats, HTTP status codes, and error fields exactly as they are. The frontend must never experience a breaking change.
*   **No Route Deletion**: Do not delete or rename existing routes in `Routes.js` or `PostControllers/index.js` without first mapping and implementing the equivalent logic in the target layout.

---

## 2. 🚫 CRITICAL: "DO NOT TOUCH" Zones

Until all core migration phases (Phases 1 through 3) are fully completed, tested, and approved, the following subsystems **must not be modified, refactored, or moved**:

```
[DO NOT TOUCH]
├── Models/                     # All Mongoose schemas and indexes (articles, jobs, users, profiles, notifications)
├── Authentication Flow/        # googleAuth.js, linkedInAuth.js, and auth.js middleware
├── Redis Token Flow/           # Token and user session caching logic in UserController.js
└── Production Env Handling/    # Existing app.js, db.js, and .env loading mechanisms
```

---

## 3. Secret Management & Compliance
*   **Zero Exposed Secrets**: Never write, hardcode, or comment secrets, API keys, passwords, or tokens in source code or documentation.
*   **Exclusive Env Usage**: All keys must be fetched dynamically using `process.env.VARIABLE_NAME`.
*   **Centralized Config**: Rely on `config/env.js` (once implemented in Phase 1) for schema validation of all environments.

---

## 4. Enforcement Checklist
Before submitting a pull request or merging changes, the AI agent must verify:
- [ ] No changes have been made to the **DO NOT TOUCH** list.
- [ ] No API endpoint contracts were broken.
- [ ] No secrets are checked into the diff.
- [ ] Only one domain was touched.
