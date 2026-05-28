# 📈 SCALABILITY & PERFORMANCE RULES

This document defines performance and scalability guidelines to prevent bottlenecks, latency spikes, resource exhaustion, and memory leaks.

---

## 1. Mongoose & Database Scaling

### 1.1 Serverless Connection Pool Management
*   **Keep Pool Size Small**: In serverless deployments (Vercel), massive connection pools will quickly exhaust database socket limits. Set `maxPoolSize` carefully:
    ```javascript
    // In db.js: limit connection pool size per serverless invocation
    const options = {
        maxPoolSize: process.env.NODE_ENV === 'production' ? 5 : 10,
        minPoolSize: 2,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 45000,
    };
    ```
*   **Avoid Idle Connections**: Enable connection timeout and socket timeout options to prune dead/idle sockets promptly.

### 1.2 Indexes Required
Every query that filters or sorts data must be backed by an index:
- [ ] Single field index: `userId: 1`
- [ ] Sort order index: `createdAt: -1`
- [ ] Compound indexes for frequent relational queries: `UserSchema.index({ email: 1, role: 1 })`
- [ ] Use `explain('executionStats')` on new complex queries to verify that full collection scans are avoided.

### 1.3 Subdocument Limits (Comments & Nested Arrays)
*   **The 16MB Rule**: Embedded arrays (like `comments` in `ArticleSchema`) must never be loaded unboundedly.
*   **Phase 5 Restructure Requirement**: Shift comments to a standalone schema referencing `articleId` so comment threads can be paginated in chunks of 20:
    ```javascript
    // Comment Model (Target Architecture)
    const CommentSchema = new Schema({
      articleId: { type: Schema.Types.ObjectId, ref: 'Article', index: true },
      userId: { type: Schema.Types.ObjectId, ref: 'User' },
      text: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    });
    ```

---

## 2. Asynchronous Operations Policy

### 2.1 🚫 NO AWAIT IN LOOPS
Sequential execution of asynchronous calls inside loops blocks Event Loop resources and leads to severe API latency.

*   **Violating Pattern**:
    ```javascript
    // BAD: Loop executes sequentially, waiting on the database each cycle.
    for (const user of users) {
      await sendNotification(user.id);
    }
    ```
*   **Approved Pattern (Batching / Concurrency)**:
    ```javascript
    // GOOD: All calls are fired concurrently.
    const promises = users.map(user => sendNotification(user.id));
    await Promise.all(promises);
    ```
*   **Approved Pattern (Bulk Writes)**:
    When updating multiple MongoDB records, always prefer `bulkWrite` or `updateMany` over running `save()` on individual model instances in a loop.

---

## 3. Web Scraping & Worker Architecture

### 3.1 Scraping Concurrency Limit
*   **Puppeteer Memory Guard**:Headless Chrome instances consume high amounts of memory (150MB–300MB per tab). Limit concurrent scraping operations to a maximum of **2 active browsers** on standard servers.
*   **Process Pruning**: Always enclose scraping operations inside standard `try/finally` blocks to guarantee `browser.close()` runs even if a scraping error occurs:
    ```javascript
    let browser;
    try {
      browser = await puppeteer.launch();
      // Scrape logic
    } finally {
      if (browser) await browser.close();
    }
    ```

### 3.2 Serverless Offloading (Target State)
*   Scraping runs must not occur within the standard API request lifecycle.
*   Trigger scrapers via a separate task manager, and write results back to the database asynchronously.

---

## 4. Real-time Notifications & Messaging (Queue Policy)

*   **Event Decoupling**: All Pusher real-time triggers and SMTP/Resend email notifications must be decoupled from the primary HTTP request/response thread.
*   **Queue Standard**: Utilize **BullMQ** with Redis to handle email notifications, background calculations, and third-party API dispatches.
*   **Failure Isolation**: If a third-party notification fails (e.g., Pusher is offline), it must not crash the parent HTTP request. The job will simply retry inside the background queue.
