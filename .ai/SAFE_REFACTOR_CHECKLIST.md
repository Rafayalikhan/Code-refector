# 📑 SAFE REFACTOR & REGRESSION CHECKLIST

This checklist must be strictly followed before, during, and after any refactoring action in the `BR_Backend_server` codebase.

---

## 1. Pre-Change Checklist (Preparation Phase)

- [ ] **Branch Creation**: Ensure all work is done on a dedicated feature/refactoring branch (e.g. `refactor/split-post-controller`). Never refactor directly on `main` or `development`.
- [ ] **Run Current Test Suite**: Execute existing Jest tests (`npm run test` or standard test runner) and verify 100% of current tests are passing.
- [ ] **Backup Crucial Files**: If refactoring a complex component, create a temporary manual backup file (e.g. `postController.js.bak`) to easily reference original implementations.
- [ ] **Identify API Contracts**: Document the exact route, HTTP verb, request body payload structure, and response output shape of the target endpoint before making any edits.
- [ ] **Check Env Setup**: Ensure local `.env` values are set and a local MongoDB connection is available for rapid verification.

---

## 2. In-Progress Refactoring Steps (Execution Phase)

- [ ] **Preserve Route Names**: Keep Express route paths exactly as they are. Do not change paths, variable parameters (like `:id`), or auth headers.
- [ ] **Incremental Refactoring**: Refactor one function at a time. Do not attempt a global sweep. For example, extract `likeArticle` and verify it before moving to `likeJob`.
- [ ] **Isolate Data Models**: Keep database schemas intact. Do not add or rename schema fields during architectural refactoring.
- [ ] **Correct Error Boundaries**: Ensure try/catch blocks are placed around extracted logic. Throw standard errors so the Express global handler catches them.
- [ ] **Double-Check Auth Placement**: Ensure auth middlewares (`auth`, `authenticateApiKey`) are placed in the correct order in route files.

---

## 3. Post-Change Checklist (Verification Phase)

- [ ] **Validate Code Structure**: Verify the refactored code successfully compiles without import or syntax errors.
- [ ] **Re-run Jest Suite**: Run all unit and integration tests again. Verify no regressions occur:
    ```bash
    npm run test
    ```
- [ ] **Test with Postman/Curl**: Run manual HTTP requests to the refactored endpoint and verify the status code and JSON payload exactly match original specifications.
- [ ] **Check Database States**: Perform a test action (e.g. creating a post) and verify MongoDB records are written with the correct schema shape, references, and IDs.
- [ ] **Review Console Logs**: Watch console logs to ensure no unhandled promise rejections or database pool warnings occur.
- [ ] **Remove Trash & Backups**: Delete all backup files (`*.bak`) and verify no debugging scripts were committed.

---

## 4. Rollback Plan (In case of failure)

If verification fails or unexpected production issues occur:
1.  **Immediate Reversion**: Revert changes instantly using git:
    ```bash
    git checkout -- path/to/failed/file.js
    ```
    Or discard the current branch:
    ```bash
    git reset --hard HEAD
    ```
2.  **Restore Backup**: If manual backups were created, copy the contents of the backup (`*.bak`) directly over the failed file.
3.  **Restore DB State**: If schema updates were made, run database recovery scripts to revert Mongoose documents to their original layout.
4.  **Log Analysis**: Pull application logs, isolate the failing stack trace, and document the root cause before attempting the change again.
