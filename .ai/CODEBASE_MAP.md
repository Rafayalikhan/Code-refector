# 🗺️ CODEBASE MODULE MAP & OWNERSHIP

This document outlines the current structural modules of the `BR_Backend_server` and documents the architectural dependencies and boundaries.

---

## 1. Domain Module Boundaries

The codebase is logically split into five main modules. Currently, these domains are heavily coupled within `postController.js` and `UserController.js`, but will be cleanly separated in subsequent phases.

```
[BR_Backend_server]
 ├── 👥 USER & PROFILE DOMAIN   (UserController.js, userModel.js, userprofile.js)
 ├── 📰 ARTICLE DOMAIN          (postController.js, article.js, comment.js)
 ├── 💼 JOB DOMAIN              (postController.js, job.js, apiJobs.js, jobFetcher.js)
 ├── ⚠️ ISSUE DOMAIN             (postController.js, issue.js, emailService.js)
 ├── 🎓 LEARN DOMAIN             (postController.js, learn.js, UserLearn.js)
 ├── 🕸️ SCRAPING DOMAIN          (services/index.js, aecScrapingService.js, *Scraper.js)
 └── 🔔 NOTIFICATION DOMAIN      (postController.js, notification.js, Pusher integration)
```

---

## 2. High-Level Dependency Graph

The current flow of execution starts at the router and directly interacts with Mongoose schemas and third-party integrations inline inside the controllers.

```mermaid
graph TD
    Router[Routes & PostControllers/index.js] --> UserController[UserController.js]
    Router --> PostController[postController.js]
    Router --> ScrapingRoutes[services/index.js]

    %% User Domain Connections
    UserController --> UserModel[(User & Profile Models)]
    UserController --> Redis[(Redis client)]
    UserController --> Resend[Resend Email API]

    %% Post Domain Connections
    PostController --> ContentModels[(Article, Job, Issue, Learn Models)]
    PostController --> Cloudinary[Cloudinary SDK]
    PostController --> Pusher[Pusher real-time client]
    PostController --> OpenAI[OpenAI API Client]

    %% Scraping Domain Connections
    ScrapingRoutes --> aecService[aecScrapingService.js]
    aecService --> IndividualScrapers[Foster, Gensler, MVRDV, Nikken Scrapers]
    IndividualScrapers --> Puppeteer[Puppeteer Browsers]
    IndividualScrapers --> ProjectModel[(Project Model)]
```

---

## 3. Detailed Component Map

| Component | Responsibility | Current Location | Target Location (Phase 3) |
|---|---|---|---|
| **Auth & Sessions** | Handle Passport strategies, JWT token issuance, and password resets | `Controllers/UserController.js` | `controllers/auth.controller.js` |
| **Profile Management** | User profile updates, work experience additions, and picture uploads | `Controllers/UserController.js` | `controllers/user.controller.js` |
| **Articles** | Standard social post creation, likes, sharing, and comments | `PostControllers/postController.js` | `controllers/article.controller.js` |
| **Jobs (Manual/API)** | Posting standard jobs, likes, and JSearch API job ingestion | `PostControllers/postController.js`, `jobFetcher.js` | `controllers/job.controller.js` |
| **Issues** | Reporting architectural problems, triggering emails to all users | `PostControllers/postController.js` | `controllers/issue.controller.js` |
| **Learn Content** | Training materials, videos, YouTube URL runs | `PostControllers/postController.js` | `controllers/learn.controller.js` |
| **Scraper Triggers** | Scraping Gensler, Foster, etc. and pushing records to MongoDB | `services/index.js`, `services/aecScrapingService.js` | `controllers/scraping.controller.js` |
| **Realtime** | Instantiating Pusher and triggering events across channels | Inside individual controller methods | `services/realtime.service.js` |
| **Notifications** | Saving notification records in database | Inside individual controller methods | `services/notification.service.js` |
| **Email Service** | NodeMailer Gmail SMTP and Resend setups | `utils/emailService.js` | `services/email.service.js` |

---

## 4. Architectural Boundaries Policy
1.  **Strict Domain Isolation**: Controllers inside a domain (e.g., `article.controller.js`) must not import functions or helpers directly from other controllers.
2.  **Shared Concerns**: Shared routines (such as generic likes/comments, media uploads, real-time broadcasts) must reside exclusively inside the `services/` layer and be accessed via dependency-injected interfaces.
3.  **Strict Data Separation**: Ensure models are accessed exclusively through abstract service helper routines or repositories to prevent schema pollution.
