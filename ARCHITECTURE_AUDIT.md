# 🏗️ ARCHITECTURE AUDIT — BIMrely Backend Server

**Auditor**: Principal Engineering Review  
**Date**: 2026-05-27  
**Codebase**: `BR_Backend_server` (Node.js / Express / MongoDB / Redis)  
**Deployment**: Vercel Serverless  

---

## 1. Executive Summary

This is an **early-stage, monolithic Express.js backend** that has grown organically without enforced architectural discipline. It serves a social platform for the AEC (Architecture, Engineering, Construction) industry — featuring articles, jobs, issues, learning content, notifications, web scraping, and OAuth authentication.

The codebase is currently at **Maturity Level 1 (Ad-hoc)** — functional but brittle, with significant structural and security debt that will become blocking at scale.

> [!CAUTION]
> **Critical finding**: Production secrets (API keys, database credentials, OAuth secrets, SMTP passwords) are **hardcoded in source code** and committed to Git. This is the single most dangerous issue in the entire codebase.

---

## 2. Architecture Style

### Current Pattern: **Monolithic Fat-Controller MVC (without the M or V)**

```
index.js (entry)
  └── app.js (Express setup)
       └── Routes.js (route mounting)
            ├── Controllers/index.js → UserController.js (892 lines)
            ├── PostControllers/index.js → postController.js (4,479 lines)
            └── services/index.js → scraping routes (898 lines)
```

**What it should be**: Layered architecture with Controller → Service → Repository → Model separation.

**What it actually is**: Controller → Model (direct). Controllers contain 100% of the business logic, data access, notification logic, email sending, Pusher triggers, and error handling.

### Architecture Diagram (Current State)

```mermaid
graph TD
    A[index.js - Entry Point] --> B[app.js - Express Config]
    B --> C[Routes.js - Router Mount]
    C --> D[Controllers/index.js]
    C --> E[PostControllers/index.js]
    C --> F[services/index.js]
    D --> G["UserController.js (892 lines)<br/>Auth + Profile + Email + LinkedIn"]
    E --> H["postController.js (4,479 lines)<br/>Articles + Jobs + Issues + Learn<br/>+ Comments + Likes + Shares<br/>+ Notifications + OpenAI + YouTube<br/>+ Search + Upload"]
    F --> I["Scraping Routes (898 lines)<br/>+ Inline Puppeteer logic"]
    G --> J[(MongoDB)]
    H --> J
    H --> K[Pusher]
    H --> L[Cloudinary]
    H --> M[OpenAI API]
    I --> N[Puppeteer]
    I --> J
    
    style G fill:#ff6b6b,stroke:#c0392b
    style H fill:#ff0000,stroke:#c0392b,color:#fff
    style I fill:#ff6b6b,stroke:#c0392b
```

---

## 3. Folder Structure Analysis

### Current Structure

```
BR_Backend_server/
├── Controllers/            # User-related controllers (auth, profile)
│   ├── index.js            # User routes
│   └── UserController.js   # 892 lines - auth, profile, linkedin, email, feedback
├── PostControllers/        # Content-related controllers
│   ├── index.js            # Content routes (460+ lines of route definitions)
│   └── postController.js   # 4,479 lines - THE MEGA FILE
├── Models/                 # Mongoose schemas
│   ├── userModel.js
│   ├── userprofile.js
│   ├── article.js
│   ├── job.js
│   ├── issue.js
│   ├── learn.js
│   ├── UserLearn.js
│   ├── notification.js
│   ├── Project.js
│   ├── apiJobs.js
│   ├── comment.js
│   ├── feedback.js
│   ├── libary.js           # Typo: should be "library"
│   ├── like.js
│   ├── reply.js
│   ├── share.js
│   └── ScrapingLog.js
├── Socket/                 # Entirely commented out
│   └── socket.js           # Dead code
├── cloudinary/             # Single config file
│   └── cloudinaryConfig.js
├── config/                 # Redis + rate limiter
│   ├── redis.js
│   └── rateLimiter.js
├── jobs/                   # Scraping scheduler
│   └── scrapingScheduler.js
├── lib/                    # Single axios file
│   └── axios.js
├── middleware/             # Auth middleware
│   ├── auth.js
│   ├── apikeyAuth.js
│   ├── googleAuth.js
│   └── linkedInAuth.js
├── services/               # Scraping services + routes (mixed concerns)
│   ├── index.js            # Routes file masquerading as service
│   ├── aecScrapingService.js  # 77KB monolith
│   ├── fosterScraper.js
│   ├── genslerScraper.js
│   ├── hdrScraper.js
│   ├── mvrdvScraper.js
│   ├── nikkenScraper.js
│   ├── perkinsWillScraper.js
│   └── snohettaScraper.js
├── utils/                  # Email utilities
│   ├── emailService.js
│   ├── emailValidator.js
│   └── emailVerifier.js
├── testing/                # Load test (single file)
│   └── loadTest.js
├── __tests__/              # Jest tests
│   ├── article.test.js
│   ├── auth.test.js
│   ├── issue.test.js
│   ├── job.test.js
│   ├── learn.test.js
│   ├── profile.test.js
│   ├── rateLimit.test.js
│   └── signup.test.js
├── debug_*.js              # 8 debug files committed to repo
├── tmp-debug-foster.js
├── test_foster.js
├── socketHandler.js        # Legacy dead code (CommonJS in ESM project)
├── jobFetcher.js           # Root-level service
├── jobCleaner.js           # Root-level service
├── jobScheduler.js         # Root-level scheduler (duplicates index.js cron)
├── config.js               # Root-level config (duplicates .env patterns)
├── axios-config.js         # Root-level config (duplicates lib/axios.js)
└── index.js                # 659 lines (626 lines are commented-out code)
```

### Issues Found

| Issue | Severity | Details |
|-------|----------|---------|
| **No service layer** | 🔴 Critical | Controllers access models directly |
| **No repository layer** | 🔴 Critical | No abstraction over data access |
| **Mixed concerns in `services/`** | 🔴 High | Contains routes (index.js) AND scraping logic |
| **4,479-line postController.js** | 🔴 Critical | God object — single file handles everything |
| **Root-level service files** | 🟡 Medium | jobFetcher, jobCleaner, jobScheduler should be in `services/` or `jobs/` |
| **8 debug files in repo** | 🟡 Medium | Should be gitignored or in a scratch directory |
| **Dead code (socketHandler.js)** | 🟡 Medium | CommonJS file in ESM project, not imported anywhere |
| **Duplicate configs** | 🟡 Medium | `config.js`, `axios-config.js`, `lib/axios.js` |
| **Typo: `libary.js`** | 🟢 Low | Model filename has a typo |
| **No DTO/validation layer** | 🔴 High | No input validation framework (e.g., Joi, Zod) |

---

## 4. SOLID Violations

### 4.1 Single Responsibility Principle (SRP) — ❌ VIOLATED EVERYWHERE

[postController.js](file:///e:/bimrley-backend/BR_Backend_server/PostControllers/postController.js) (4,479 lines) handles:
- Article CRUD
- Job CRUD
- Issue CRUD
- Learn/UserLearn CRUD
- Comment CRUD (for all entity types)
- Reply CRUD (with nesting)
- Like/Unlike (for all entity types)
- Share (for all entity types)
- Notification creation and delivery
- Pusher real-time event triggers
- Profile picture upload
- OpenAI integration
- YouTube API integration
- Job search/filtering
- File upload to Cloudinary
- Mention detection and notification
- Email notification for issues

**This single file has at least 15 distinct responsibilities.**

[UserController.js](file:///e:/bimrley-backend/BR_Backend_server/Controllers/UserController.js) (892 lines) handles:
- User signup
- User signin (with Redis caching)
- LinkedIn OAuth (token exchange, profile fetch, user creation, callback)
- User profile CRUD
- Password reset / change
- Email sending (nodemailer + Resend)
- Feedback submission

### 4.2 Open/Closed Principle (OCP) — ❌ VIOLATED

Adding a new content type (e.g., "Event") would require:
1. New model file
2. Modifications to postController.js (copy-paste existing like/comment/share handlers)
3. Modifications to PostControllers/index.js routes
4. No ability to extend through abstractions

### 4.3 Liskov Substitution Principle (LSP) — N/A (no inheritance used)

### 4.4 Interface Segregation Principle (ISP) — ❌ VIOLATED

All content operations are imported from a single file. Route files import 90+ functions from postController.js:
```javascript
import { getallArticle, createArticle, updateArticle, deleteArticle, 
  getallJob, createJob, updateJob, deleteJob, getallIssue, createIssue, 
  /* ...67 more imports... */
} from "../PostControllers/postController.js";
```

### 4.5 Dependency Inversion Principle (DIP) — ❌ VIOLATED

Controllers depend directly on:
- Mongoose models (concrete)
- Pusher instance (concrete, instantiated at module level)
- OpenAI instance (concrete, with hardcoded API key)
- Cloudinary SDK (concrete)
- No dependency injection, no interfaces, no IoC container

---

## 5. Fat Controller Analysis

### postController.js — The 4,479-Line God Object

| Function Category | Approximate Lines | Functions Count |
|-------------------|-------------------|-----------------|
| Article CRUD | ~200 | 4 |
| Job CRUD | ~200 | 4 |
| Issue CRUD | ~300 | 4 |
| Learn CRUD | ~400 | 6 |
| Like (Article/Job/Issue/Learn/Comment/Reply/Project) | ~600 | 10+ |
| Comment (Article/Job/Issue/Learn/Project) | ~700 | 10+ |
| Share (Article/Job/Issue/Learn/Project) | ~500 | 10+ |
| Notifications | ~300 | 4 |
| Upload/Profile Pic | ~100 | 1 |
| OpenAI | ~100 | 2 |
| YouTube | ~200 | 2 |
| Job API Search | ~400 | 8 |
| Commented-out code | ~500+ | N/A |

> [!WARNING]
> Over **75% of the logic in this file is copy-pasted** with entity names changed (Article → Job → Issue → Learn). This is the #1 source of bugs when one entity's handler gets fixed but others don't.

---

## 6. Duplicated Logic

### 6.1 Like Handler Duplication

The following functions are near-identical:
- `likeArticle` (~80 lines)
- `likeJob` (~80 lines)  
- `likeIssue` (~80 lines)
- `likeLearn` (~80 lines)
- `likeProject` (~80 lines)

**~400 lines of duplicated code** that should be a single generic `likeEntity(entityType, entityId)` function.

### 6.2 Comment Handler Duplication

- `commentArticle` (~140 lines)
- `commentJob` (~110 lines)
- `commentIssue` (~110 lines)
- `commentLearn` (~110 lines)
- `commentOnProject` (~110 lines)

**~580 lines of duplicated code.**

### 6.3 Share Handler Duplication

- `shareArticle` (~60 lines)
- `shareJob` (~60 lines)
- `shareIssue` (~60 lines)
- `shareLearn` (~60 lines)
- `shareProject` (~60 lines)

**~300 lines of duplicated code.**

### 6.4 Comment Like Duplication

- `likeComment` (Article) (~90 lines)
- `likeCommentJob` (~90 lines)
- `likeCommentIssue` (~90 lines)
- `likeCommentLearn` (~90 lines)

**~360 lines of duplicated code.**

### 6.5 CRUD Duplication

- `getallArticle` / `getallJob` / `getallIssue` / `getAllUserLearn` — identical pagination pattern
- `createArticle` / `createJob` / `createIssue` / `createLearn` — identical upload + save pattern
- `deleteArticle` / `deleteJob` / `deleteIssue` — identical delete pattern

### Total duplicated code: **~2,000+ lines** (roughly 45% of postController.js)

---

## 7. Tight Coupling

### 7.1 Direct Model Access in Controllers
```javascript
// Every controller directly imports and uses Mongoose models
const article = await Article.findById(articleId);
const user = await User.findById(userId);
const profile = await Profile.findOne({ userId });
```
No repository pattern, no abstraction layer.

### 7.2 Pusher Hardcoded in Controllers
```javascript
// Pusher instance created at module level in postController.js
const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID,
  key: process.env.PUSHER_KEY,
  // ...
});
// Called inline in 25+ places throughout the controller
pusher.trigger('article-channel', 'like-article', { ... });
```

### 7.3 Cloudinary Hardcoded in Controllers
```javascript
// Direct Cloudinary upload calls in controller functions
const result = await cloudinary.uploader.upload(file.path, {
  folder: 'Article',
});
```

### 7.4 OpenAI Hardcoded with Exposed API Key
```javascript
const configuration = new Configuration({
  apiKey: "sk-proj-BP6lV62ZFau9k1uSFyoifNvX00Ihytx_..."  // HARDCODED IN SOURCE
});
```

---

## 8. Missing Layers & Abstractions

| Missing Layer | Impact | Description |
|---------------|--------|-------------|
| **Service Layer** | 🔴 Critical | Business logic should be in services, not controllers |
| **Repository Layer** | 🔴 High | Data access should be abstracted from business logic |
| **DTO / Request Validation** | 🔴 High | No input validation (Joi/Zod/class-validator) |
| **Error Handling Layer** | 🔴 High | Custom error classes, centralized error handler |
| **Notification Service** | 🟡 High | Notification logic is inline in 20+ controller functions |
| **Real-time Service** | 🟡 High | Pusher calls scattered across all controllers |
| **Upload Service** | 🟡 Medium | Cloudinary logic repeated in every create handler |
| **Auth Service** | 🟡 Medium | JWT signing/verification scattered |
| **Config Manager** | 🟡 Medium | 3 different config files, secrets in source code |
| **Logger** | 🟡 Medium | Using `console.log` everywhere, no structured logging |
| **Response Formatter** | 🟢 Low | Inconsistent response shapes across endpoints |
| **Pagination Helper** | 🟢 Low | Same pagination code repeated in every list endpoint |

---

## 9. Bad Async Patterns

### 9.1 Fire-and-Forget IIFE in Controller
```javascript
// UserController.js:772 — feedback email sent as fire-and-forget
(async function() {
  try {
    const data = await resend.emails.send({ ... });
    console.log(data);
  } catch (error) {
    console.error(error);  // Error silently swallowed
  }
})();
```

### 9.2 Missing Error Handling in Delete Operations
```javascript
// postController.js — No try/catch on delete operations
export const deleteArticle = async (req, res) => {
  const id = req.params.id;
  const article = await Article.findByIdAndRemove(id);  // No error handling
  res.status(202).json({ article, message: "succsessfully deleted" });
};
```

### 9.3 Notification Saves in Loops (No Batch)
```javascript
// 20+ places like this:
for (const mentionedProfile of mentionedProfiles) {
  const notification = new Notification({ ... });
  await notification.save();  // Sequential await in loop
  pusher.trigger(...);         // Fire-and-forget
}
```
Should use `Promise.all()` or `bulkWrite()`.

### 9.4 Unhandled Promise in Cron Jobs
```javascript
// index.js:10 — cron callback has no error boundary
cron.schedule('0 9 * * 1,3,5', async () => {
  await fetchAndSaveJobs();  // If this throws, cron silently fails
});
```

### 9.5 Duplicate Cron Registration
```javascript
// index.js has cron schedules
// jobScheduler.js ALSO has cron schedules (with different frequencies!)
// Both import the same functions — double execution risk
```

---

## 10. Technical Debt Inventory

| Debt Item | Files Affected | Estimated Cleanup |
|-----------|---------------|-------------------|
| 626 lines of commented code in index.js | index.js | 1 hour |
| 500+ lines of commented code in postController.js | postController.js | 2 hours |
| 100+ lines of commented code in auth files | middleware/*.js | 1 hour |
| 8 debug files committed to repo | debug_*.js, tmp-*.js, test_*.js | 30 min |
| Dead socketHandler.js (CommonJS in ESM project) | socketHandler.js | 15 min |
| Dead Socket/socket.js (entirely commented out) | Socket/socket.js | 15 min |
| Duplicate config files | config.js, axios-config.js, lib/axios.js | 30 min |
| Typo in model name (`libary.js`) | Models/libary.js | 15 min |
| Inconsistent import patterns | Multiple files | 2 hours |
| `mongoose` import missing in PostControllers/index.js line 424 | PostControllers/index.js | 15 min |

---

## 11. Recommended Target Architecture

```mermaid
graph TD
    A[index.js - Entry] --> B[app.js - Express Setup]
    B --> C[routes/]
    C --> D[controllers/]
    D --> E[services/]
    E --> F[repositories/]
    F --> G[(MongoDB)]
    
    E --> H[NotificationService]
    E --> I[RealtimeService - Pusher]
    E --> J[UploadService - Cloudinary]
    E --> K[EmailService]
    E --> L[AuthService]
    
    D --> M["middleware/<br/>auth, validation, error-handler"]
    
    subgraph "Missing Layers to Add"
        E
        F
        H
        I
        J
    end
    
    style E fill:#2ecc71,stroke:#27ae60
    style F fill:#2ecc71,stroke:#27ae60
    style H fill:#2ecc71,stroke:#27ae60
    style I fill:#2ecc71,stroke:#27ae60
    style J fill:#2ecc71,stroke:#27ae60
```

### Target Folder Structure

```
src/
├── config/
│   ├── database.js
│   ├── redis.js
│   ├── cloudinary.js
│   ├── pusher.js
│   └── env.js           # centralized env validation
├── middleware/
│   ├── auth.js
│   ├── validate.js       # request validation middleware
│   ├── errorHandler.js
│   ├── rateLimiter.js
│   └── upload.js         # multer config
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── article.routes.js
│   ├── job.routes.js
│   ├── issue.routes.js
│   ├── learn.routes.js
│   ├── project.routes.js
│   └── scraping.routes.js
├── controllers/
│   ├── auth.controller.js
│   ├── user.controller.js
│   ├── article.controller.js
│   ├── job.controller.js
│   ├── issue.controller.js
│   ├── learn.controller.js
│   ├── project.controller.js
│   └── scraping.controller.js
├── services/
│   ├── auth.service.js
│   ├── content.service.js    # Generic CRUD for all content types
│   ├── interaction.service.js # Like/Comment/Share/Mention
│   ├── notification.service.js
│   ├── realtime.service.js   # Pusher abstraction
│   ├── upload.service.js     # Cloudinary abstraction
│   ├── email.service.js
│   ├── job-fetcher.service.js
│   └── scraping/
│       ├── base.scraper.js
│       ├── gensler.scraper.js
│       ├── foster.scraper.js
│       └── ...
├── repositories/
│   ├── user.repository.js
│   ├── article.repository.js
│   ├── job.repository.js
│   └── notification.repository.js
├── models/
│   ├── User.js
│   ├── Profile.js
│   ├── Article.js
│   └── ...
├── validators/
│   ├── auth.validator.js
│   ├── article.validator.js
│   └── ...
├── utils/
│   ├── logger.js
│   ├── response.js
│   ├── pagination.js
│   └── errors.js
└── jobs/
    ├── job-fetcher.cron.js
    ├── job-cleaner.cron.js
    └── scraping.cron.js
```

---

## 12. Prioritized Refactoring Roadmap

### Phase 1 — Emergency (Week 1) 🚨
1. **Remove all hardcoded secrets** from source code
2. **Rotate all compromised credentials** (MongoDB, OAuth, API keys, SMTP, Cloudinary, OpenAI, Pusher)
3. Add `.env` to `.gitignore` and use environment variables exclusively
4. Remove all debug files from the repository

### Phase 2 — Foundation (Weeks 2-3) 🏗️
1. Create a proper service layer
2. Extract `NotificationService` from controllers
3. Extract `RealtimeService` (Pusher abstraction)
4. Extract `UploadService` (Cloudinary abstraction)
5. Add input validation (Joi/Zod)
6. Add centralized error handling

### Phase 3 — Controller Split (Weeks 3-5) 🔪
1. Split postController.js into domain-specific controllers
2. Create generic `InteractionService` for like/comment/share
3. Eliminate all duplicated code
4. Extract routes into separate files per domain

### Phase 4 — Quality (Weeks 5-7) 🧪
1. Add structured logging (Winston/Pino)
2. Improve test coverage
3. Add integration tests
4. Clean up all commented-out code
5. Fix async anti-patterns

### Phase 5 — Architecture (Weeks 7-10) 🎯
1. Add repository layer
2. Add DTOs and response formatters
3. Add request/response middleware pipeline
4. Consider moving to TypeScript
5. Add API documentation (Swagger/OpenAPI)
