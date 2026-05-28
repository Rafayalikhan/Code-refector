# 🏛️ ENTERPRISE ARCHITECTURE PRINCIPLES

This document defines the core software engineering standards and design patterns adopted by the `BR_Backend_server` codebase. All future refactoring actions must strictly adhere to these architectural tenets.

---

## 1. Code Design Principles

### 1.1 SOLID Principles
*   **Single Responsibility Principle (SRP)**: Each class, controller, service, or module must have exactly one reason to change. Large files like `postController.js` must be divided into focused, domain-specific modules.
*   **Open/Closed Principle (OCP)**: Software entities should be open for extension but closed for modification. Implement abstract layers (e.g., a base scraper) to allow new engines to be added without modifying the core scraper coordinator.
*   **Liskov Substitution Principle (LSP)**: Subtypes must be substitutable for their base types without altering application correctness.
*   **Interface Segregation Principle (ISP)**: Clients should not be forced to depend on interfaces or functions they do not use. Separate massive controllers into distinct domain interfaces.
*   **Dependency Inversion Principle (DIP)**: High-level modules must not depend on low-level modules; both must depend on abstractions. Controllers must not instantiate third-party clients directly.

### 1.2 DRY (Don't Repeat Yourself) & KISS (Keep It Simple, Stupid)
*   **Zero Logic Duplication**: Common operations (such as likes, comments, and shares) must not be copy-pasted across different models. Unify these patterns into generic services.
*   **Code Simplicity**: Avoid over-engineering. Write clean, readable, well-commented code. Prefer simple, maintainable algorithms over overly optimized, hard-to-read abstractions.

---

## 2. Layered Architecture

The target architecture organizes the application into clean, distinct layers, separating HTTP routing, business logic, and database access.

```
┌────────────────────────────────────────────────────────┐
│                      HTTP ROUTING                      │ (routes/)
└───────────────────────────┬────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────┐
│                   CONTROLLERS LAYER                    │ (controllers/)
│  • Parses query arguments & headers                    │
│  • Delegates processing to the services layer          │
│  • Formats standardized HTTP response payloads         │
└───────────────────────────┬────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────┐
│                     SERVICES LAYER                     │ (services/)
│  • Contains 100% of core business rules                │
│  • Triggers email, Pusher, and OpenAI dispatches       │
│  • Coordinates transaction integrity                   │
└───────────────────────────┬────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────┐
│                    REPOSITORY LAYER                    │ (repositories/)
│  • Isolates Mongoose database operations               │
│  • Supplies indexes and optimized queries              │
└────────────────────────────────────────────────────────┘
```

---

## 3. Architecture Patterns

### 3.1 Service Pattern
All business rules and logic are extracted from Express controllers into standalone Service classes.
*   Services must not access `req` or `res` objects directly. They consume clean inputs (parameters) and return structured JavaScript objects.

### 3.2 Repository Pattern
Database querying, model instantiation, updates, and deletes are isolated inside Repositories.
*   Controllers and Services never invoke Mongoose query builders (like `.find()`, `.findOneAndUpdate()`) directly. They call corresponding repository methods.

### 3.3 Dependency Injection (DI)
Services and third-party dependencies are injected into controllers via constructor injection. This makes testing controllers and services simple by allowing mock instances to be injected.
*   Example:
    ```javascript
    class ArticleController {
      constructor(articleService) {
        this.articleService = articleService;
      }
      
      async getArticles(req, res) {
        const data = await this.articleService.fetchAll(req.query);
        return res.status(200).json({ success: true, data });
      }
    }
    ```

---

## 4. System Support Layers

### 4.1 Validation Layer
All request payloads (`body`, `query`, `params`) must be validated prior to invoking controller logic.
*   **Framework**: Use **Joi** or **Zod** as the validation framework.
*   **Middleware Isolation**: Validation runs as a distinct router middleware layer before the controller is executed.

### 4.2 Standardized Error Handling
*   **No Stack Leaks**: Stack traces must never be exposed to the client in production.
*   **Centralized Middleware**: Catch all route errors and format them inside a single global error handler:
    ```javascript
    app.use((err, req, res, next) => {
      const statusCode = err.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal Server Error'
      });
    });
    ```
*   **Custom Exceptions**: Throw structured custom error classes (e.g. `BadRequestError`, `UnauthorizedError`, `NotFoundError`).

### 4.3 Structured Logging
*   **Logging Library**: Replace raw `console.log` statements with a structured, multi-transport logger (e.g., Winston or Pino).
*   **Log Severity**: Use proper log levels: `info` for system events, `warn` for recoverable alerts, `error` for exceptions. Never log sensitive client data or credentials.
