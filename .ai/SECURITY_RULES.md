# 🔐 SECURITY RULES & COMPLIANCE STANDARD

This document defines the strict security guidelines and secure coding practices for all developers and AI refactoring agents working on the `BR_Backend_server`.

---

## 1. Zero Exposed Secrets Policy

> [!CAUTION]
> **NO HARDCODED SECRETS**: Never commit secrets, API keys, passwords, hashes, tokens, database URIs, or private keys to the repository.

*   **Rotated Secret Enforcement**: Any key that was found hardcoded in the audit (including MongoDB strings, Google/LinkedIn secrets, OpenAI keys, Gmail SMTP passwords, Resend tokens, Cloudinary secrets) is considered compromised.
*   **Exclusive Env Access**: Use `process.env.VARIABLE_NAME` for all secrets.
*   **Centralized Env Validation**: During Phase 1, create `config/env.js` using Joi/Zod to parse, validate, and freeze all environment variables.
*   **Git Secret Scanning**: Integrate secret detection (e.g. gitleaks) before any production release.

---

## 2. Secure Authentication Standards

*   **JWT Secrets**: Use a robust, crypto-safe env key for `process.env.JWT_SECRET`. Remove all hardcoded references to `"SECRET"`.
*   **Enforced Token Expiry**: Every signed JWT token must have a standard expiry time (e.g. `{ expiresIn: '7d' }` or `{ expiresIn: '15m' }` for access tokens).
*   **Secure Session Cookies**: Configure Express session cookies securely:
    ```javascript
    cookie: {
      secure: true,      // Requires HTTPS
      httpOnly: true,    // Prevents XSS cookie theft
      sameSite: 'strict',// Mitigates CSRF
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
    ```

---

## 3. Mandatory Authorization Rules

### 3.1 Resource Ownership Verification (Mandatory in Phase 1)
Every route that updates (`PUT`/`PATCH`) or deletes (`DELETE`) resources must implement strict ownership verification.

*   **Middleware Pattern**:
    ```javascript
    import { Article } from '../Models/article.js';

    export const verifyArticleOwnership = async (req, res, next) => {
      const { id } = req.params;
      const userId = req.userId;
      
      const article = await Article.findById(id);
      if (!article) {
        return res.status(404).json({ success: false, message: 'Article not found' });
      }
      
      if (article.userId.toString() !== userId.toString()) {
        return res.status(403).json({ success: false, message: 'Unauthorized action' });
      }
      
      req.article = article; // Pass populated resource down the pipeline
      next();
    };
    ```

---

## 4. Input Sanitization & Injection Defense

*   **NoSQL Injection Defense**: Use `mongo-sanitize` on all request bodies (`req.body`, `req.query`, `req.params`) to strip out characters like `$` and `.`.
*   **Regex Sanitization**: Before using unsanitized user query strings inside a `$regex` Mongoose query, always escape regular expression operators:
    ```javascript
    const escapeRegex = (string) => string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    ```
*   **XSS Protection**: HTML entities must be escaped using a sanitization library (such as `dompurify` or `sanitize-html`) before storing user-generated markup in the database.

---

## 5. Security Middleware Configuration

*   **Helmet Headers**: Apply `helmet()` globally in `app.js` to set secure HTTP headers (e.g., Content Security Policy, X-Frame-Options, X-Content-Type-Options).
*   **Domain CORS Restrictions**: Limit CORS globally to specific whitelisted origins. Do not use open wildcards (`*`) in production.
    ```javascript
    app.use(cors({
      origin: [process.env.FRONTEND_URL],
      credentials: true
    }));
    ```
*   **Strict Rate Limiting**: Ensure rate limiting middleware (`loginLimiter`, `registerLimiter`, `generalLimiter`) is consistently mounted across all public-facing endpoints. Rate limits for expensive scraping actions must be strictly enforced.
