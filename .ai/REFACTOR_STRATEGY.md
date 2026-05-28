# 🗺️ REFACTORING STRATEGY & ROADMAP

This document outlines the systematic, multi-phase roadmap for refactoring the `BR_Backend_server` monolithic codebase into a secure, decoupled, and scalable enterprise-grade application.

---

## 1. Core Refactoring Principles

1.  **Safety First**: High-risk tasks (credentials, security checks) are completed first to establish a safe environment.
2.  **Incremental Separation**: Logic is separated out step-by-step using a **Controller-Service-Repository** pattern.
3.  **No Downtime**: API contracts must remain untouched. Tests must pass at every stage.
4.  **Test-Driven Restructuring**: Ensure Jest tests are run before and after every phase to verify no regressions occur.

---

## 2. Refactoring Roadmap (5 Phases)

```mermaid
graph TD
    P1[Phase 1: Stabilization & Security] --> P2[Phase 2: Core Abstractions & Service Layer]
    P2 --> P3[Phase 3: Controller Split & Generic Services]
    P3 --> P4[Phase 4: Async Queue Architecture]
    P4 --> P5[Phase 5: Production-Ready Scaling]
```

### Phase 1 — Stabilization & Security (Immediate) 🚨
*   **Rotate and Clean Secrets**: Remove all hardcoded API keys, SMTP passwords, OAuth credentials, and database secrets from the source code.
*   **Centralize Env Configuration**: Create a validated configuration parser using Joi/Zod to ensure the application crashes immediately if required env variables are missing.
*   **Apply Ownership Verification**: Implement middleware to check if `req.userId === resource.userId` on all update and delete actions.
*   **Establish CORS & Security Headers**: Configure standard Helmet middleware and restrict CORS origins to whitelisted domains.
*   **Clean Repository Waste**: Remove all debug scripts (`debug_*.js`, `test_foster.js`) from the repository and ensure they are added to `.gitignore`.

### Phase 2 — Service Layer & Core Abstractions (Short-term) 🏗️
*   **Create Notification Service**: Extract all inline `Notification` creations from controllers into a dedicated `NotificationService`.
*   **Create Real-time Service**: Encapsulate all Pusher triggers inside a unified `RealtimeService` interface.
*   **Create Media Upload Service**: Abstract Cloudinary uploads into an `UploadService`.
*   **Establish Core Base Scraper**: Standardize Puppeteer launching, browser cleanup, and proxy usage inside an abstract `BaseScraper` class.

### Phase 3 — Controller Split & Generic Services (Medium-term) 🔪
*   **Deconstruct postController.js**: Split the 4,479-line monolith into domain-specific controllers:
    *   `article.controller.js`
    *   `job.controller.js`
    *   `issue.controller.js`
    *   `learn.controller.js`
*   **Create Generic Interaction Service**: Combine duplicate like, comment, and share behaviors into generic functions (e.g., `likeEntity(entityModel, entityId, userId)`).
*   **Consolidate Routes**: Split routes inside `PostControllers/index.js` into domain-specific router files (e.g., `routes/article.js`, `routes/job.js`).

### Phase 4 — Async Queue Architecture (Long-term) 🐂
*   **Introduce BullMQ**: Add BullMQ for background processing of notifications, emails, and scraper runs.
*   **Decouple API Request/Response Lifecycle**: Move inline Pusher triggers and email dispatches to background queue jobs, dropping API response latency to under 100ms.
*   **Ensure Connection Durability**: Handle connection retries, job failure locks, and dead-letter queueing dynamically.

### Phase 5 — Production-Ready Scaling 🚀
*   **Separate Scraping Services**: Offload heavy Puppeteer scraping to a standalone, persistent VPS worker or serverless scheduler.
*   **Refactor Database Relationships**: Decouple the embedded `comments` subdocuments from the Article schema into a separate, index-backed `Comment` collection.
*   **Improve Caching & Cache Invalidation**: Implement redis-based cache invalidation strategies for active updates on user profiles or articles.
