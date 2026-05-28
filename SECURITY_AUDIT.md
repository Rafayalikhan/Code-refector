# 🔐 SECURITY AUDIT — BIMrely Backend Server

**Auditor**: Principal Security Engineering Review  
**Date**: 2026-05-27  
**Classification**: CONFIDENTIAL  
**Codebase**: `BR_Backend_server`  

---

## 1. Executive Summary

> [!CAUTION]
> **CRITICAL**: This codebase has **15+ production secrets hardcoded in source files** and committed to version control. All credentials must be considered **compromised** and must be rotated immediately.

### Risk Score: 🔴 9.2 / 10 (Critical)

| Category | Score | Status |
|----------|-------|--------|
| Secret Management | 1/10 | 🔴 CRITICAL |
| Authentication | 4/10 | 🔴 POOR |
| Authorization | 3/10 | 🔴 POOR |
| Input Validation | 2/10 | 🔴 CRITICAL |
| CORS | 2/10 | 🔴 CRITICAL |
| Session Security | 3/10 | 🟡 POOR |
| Rate Limiting | 6/10 | 🟡 FAIR |
| Error Handling | 3/10 | 🔴 POOR |
| Dependency Security | 5/10 | 🟡 FAIR |
| Data Protection | 4/10 | 🟡 POOR |

---

## 2. CRITICAL: Hardcoded Secrets Inventory

> [!CAUTION]
> Every single one of these secrets is committed to Git history. Even after removal, they exist in Git history forever. **ALL must be rotated.**

### 2.1 Database Credentials

| Location | Secret | Risk |
|----------|--------|------|
| [.env:2](file:///e:/bimrley-backend/BR_Backend_server/.env#L2) | `mongodb+srv://rehan:6dwUyJ11leAu4enZ@cluster0.2joqm.mongodb.net/mern` | 🔴 Full database access |
| .env:8 (commented) | Second MongoDB URI (bimrely user) | 🔴 Alternative database |

### 2.2 OAuth Credentials

| Location | Secret | Risk |
|----------|--------|------|
| [googleAuth.js:12-13](file:///e:/bimrley-backend/BR_Backend_server/middleware/googleAuth.js#L12-L13) | Google OAuth `clientID` + `clientSecret` hardcoded in source | 🔴 Account takeover |
| [linkedInAuth.js:12-13](file:///e:/bimrley-backend/BR_Backend_server/middleware/linkedInAuth.js#L12-L13) | LinkedIn OAuth `clientID` + `clientSecret` hardcoded in source | 🔴 Account takeover |
| [UserController.js:28-29](file:///e:/bimrley-backend/BR_Backend_server/Controllers/UserController.js#L28-L29) | **DIFFERENT** LinkedIn `client_id` + `client_secret` hardcoded | 🔴 Account takeover |
| [.env:14-15](file:///e:/bimrley-backend/BR_Backend_server/.env#L14-L15) | LinkedIn credentials in .env | 🔴 Already in Git |

### 2.3 API Keys

| Location | Secret | Risk |
|----------|--------|------|
| [postController.js:55](file:///e:/bimrley-backend/BR_Backend_server/PostControllers/postController.js#L55) | OpenAI API key `sk-proj-BP6lV62Z...` hardcoded in source | 🔴 Financial liability |
| [.env:9](file:///e:/bimrley-backend/BR_Backend_server/.env#L9) | API key `a3eftygst4s6gdgdyd` | 🟡 Weak static key |
| [.env:10-13](file:///e:/bimrley-backend/BR_Backend_server/.env#L10-L13) | Pusher `APP_ID`, `KEY`, `SECRET`, `CLUSTER` | 🔴 Real-time abuse |
| [.env:17](file:///e:/bimrley-backend/BR_Backend_server/.env#L17) | Abstract API key `d59ddd1afd414baaa479dbb828704961` | 🟡 Service abuse |
| [jobFetcher.js:210](file:///e:/bimrley-backend/BR_Backend_server/jobFetcher.js#L210) | RapidAPI key hardcoded as fallback | 🟡 API abuse |

### 2.4 Email / SMTP Credentials

| Location | Secret | Risk |
|----------|--------|------|
| [UserController.js:749-752](file:///e:/bimrley-backend/BR_Backend_server/Controllers/UserController.js#L749-L752) | Mailtrap SMTP credentials hardcoded | 🟡 Email interception |
| [UserController.js:759](file:///e:/bimrley-backend/BR_Backend_server/Controllers/UserController.js#L759) | Resend API key `re_CD2UZ1p2_3zs51dtx3PH64jdJ2rg7MZQK` hardcoded | 🔴 Email abuse |
| [emailService.js:11-12](file:///e:/bimrley-backend/BR_Backend_server/utils/emailService.js#L11-L12) | Gmail SMTP password `vqinqhvyrujhppxk` hardcoded | 🔴 Email account compromise |
| [.env:19-20](file:///e:/bimrley-backend/BR_Backend_server/.env#L19-L20) | Gmail credentials in .env | 🔴 Already in Git |

### 2.5 Cloudinary Credentials

| Location | Secret | Risk |
|----------|--------|------|
| [cloudinaryConfig.js:5-7](file:///e:/bimrley-backend/BR_Backend_server/cloudinary/cloudinaryConfig.js#L5-L7) | Cloudinary `cloud_name`, `api_key`, `api_secret` all hardcoded | 🔴 Media storage abuse |

### 2.6 JWT / Session Secrets

| Location | Secret | Risk |
|----------|--------|------|
| [auth.js:2](file:///e:/bimrley-backend/BR_Backend_server/middleware/auth.js#L2) | `const SECRET_KEY = "SECRET"` — extremely weak | 🔴 Token forgery |
| [UserController.js:4](file:///e:/bimrley-backend/BR_Backend_server/Controllers/UserController.js#L4) | `const SECRET_KEY = "SECRET"` — duplicated | 🔴 Token forgery |
| [linkedInAuth.js:8](file:///e:/bimrley-backend/BR_Backend_server/middleware/linkedInAuth.js#L8) | `const SECRET_KEY = "SECRET"` — tripled | 🔴 Token forgery |
| [.env:16](file:///e:/bimrley-backend/BR_Backend_server/.env#L16) | `SECRET_KEY = "fsdfsdfsd"` — trivially guessable | 🔴 Token forgery |
| [app.js:17](file:///e:/bimrley-backend/BR_Backend_server/app.js#L17) | `secret: process.env.SESSION_SECRET \|\| 'keyboard cat'` — weak fallback | 🔴 Session hijacking |

---

## 3. Authentication Vulnerabilities

### 3.1 JWT Secret Inconsistency — 🔴 CRITICAL

```javascript
// middleware/auth.js — uses hardcoded "SECRET"
const SECRET_KEY = "SECRET";
const decoded = jwt.verify(token, SECRET_KEY);

// UserController.js — signs tokens with hardcoded "SECRET"
const token = jwt.sign({ email: user.email, id: user._id }, SECRET_KEY);

// UserController.js SignIn — uses process.env.JWT_SECRET || 'SECRET'
const token = jwt.sign(
  { email: existUser.email, id: existUser._id },
  process.env.JWT_SECRET || 'SECRET',
  { expiresIn: '7d' }
);
```

**Issue**: Three different secret key sources. If `JWT_SECRET` env var is set, tokens signed in `SignIn` won't be verifiable by `auth.js` middleware (which uses hardcoded `"SECRET"`). This creates an authentication bypass vector.

### 3.2 JWT Tokens Without Expiry — 🔴 HIGH

```javascript
// UserController.js - Signup and LinkedIn flows
const token = jwt.sign({ email: user.email, id: user._id }, SECRET_KEY);
// No expiresIn! Tokens are valid FOREVER.
```

Only the `SignIn` handler sets `expiresIn: '7d'`. All other token generation (signup, LinkedIn auth) creates tokens that **never expire**.

### 3.3 LinkedIn Token Exchange Stores Access Token in DB — 🟡 MEDIUM

```javascript
// UserController.js:106
existUser.accessToken = accessToken;
await existUser.save();
```
LinkedIn access tokens are stored unencrypted in the User document. If the database is breached, attackers gain access to all users' LinkedIn accounts.

### 3.4 No Token Blacklisting / Revocation — 🟡 MEDIUM

```javascript
export const logOut = async(req, res) => {
  res.cookie('jwt', '', {
    httpOnly: true,
    expires: new Date(0),
  });
  // Token itself is NOT invalidated
};
```
Logging out only clears the cookie. The JWT token remains valid until expiry. No blacklist mechanism exists.

### 3.5 Password Reset Token Not Crypto-Safe — 🟡 LOW

```javascript
const resetToken = crypto.randomBytes(20).toString('hex');
```
While `crypto.randomBytes` is fine, the reset flow uses `http://your-app-url/reset-password/${resetToken}` — a placeholder URL that will fail in production.

---

## 4. Authorization Vulnerabilities

### 4.1 No Ownership Verification on Updates/Deletes — 🔴 CRITICAL

```javascript
// ANYONE authenticated can delete ANY article
export const deleteArticle = async (req, res) => {
  const id = req.params.id;
  const article = await Article.findByIdAndRemove(id);
  // No check if req.userId === article.userId
  res.status(202).json({ article, message: "succsessfully deleted" });
};
```

This pattern exists for:
- `deleteArticle`, `updateArticle`
- `deleteJob`, `updateJob`
- `deleteIssue`, `updateIssue`
- `deleteLearn`, `updateLearn`
- `deleteComment`, `updateComment`
- `deleteCommentJob`, `updateCommentJob`
- `deleteReply`
- `deleteSharedArticle`, `deleteSharedJob`, `deleteSharedIssue`, `deleteSharedLearn`

**Any authenticated user can delete ANY other user's content.**

### 4.2 Profile Picture Upload Missing Auth — 🔴 HIGH

```javascript
// PostControllers/index.js:230-234
router.put(
  "/profile/upload-picture/:id",
  upload.single("profilePicture"),
  uploadProfilePic, auth  // ⚠️ auth is AFTER the handler!
);
```

**`auth` middleware is placed AFTER `uploadProfilePic`**. This means the upload handler runs before authentication. Anyone can upload profile pictures without logging in.

### 4.3 Notification Access Not Verified — 🟡 MEDIUM

```javascript
// getNotifications uses :userId from URL params
// An authenticated user can read any other user's notifications
router.get('/notifications/:userId', auth, getNotifications);
```

### 4.4 No Role-Based Access Control — 🟡 MEDIUM

The User model has a `role` field but it's never checked in any middleware or controller:
```javascript
role: { type: String, default: 'user' }
// Never used for authorization decisions
```

---

## 5. Input Validation Vulnerabilities

### 5.1 No Request Body Validation — 🔴 CRITICAL

Zero use of validation libraries. All request bodies are trusted:

```javascript
// Any shape of request body is accepted
const { firstName, lastName, email, password } = req.body;
// No schema validation, no type checking, no sanitization
```

### 5.2 NoSQL Injection Vectors — 🔴 HIGH

```javascript
// UserController.js - login
const existUser = await User.findOne({ email: email.toLowerCase() });
// If email is { "$gt": "" }, this returns the first user in DB
```

```javascript
// mentionUser - direct regex from user input
const users = await User.find({
  $or: [
    { firstName: { $regex: q, $options: 'i' } },  // q is unsanitized user input
    { lastName: { $regex: q, $options: 'i' } },
    { email: { $regex: q, $options: 'i' } }
  ]
});
```
Unsanitized user input used directly in `$regex`. Attackers can craft ReDoS patterns.

### 5.3 XSS in User-Generated Content — 🟡 MEDIUM

Comment text, article text, and other user content is stored and returned without sanitization:
```javascript
const comment = new Comment({
  text: text,  // Raw user input stored directly
});
```

### 5.4 Missing Content-Type Validation on Uploads — 🟡 MEDIUM

```javascript
const cloudinaryStorage = new CloudinaryStorage({
  params: {
    allowed_formats: ['jpg', 'jpeg', 'png', 'mp4','mov'],
    resource_type: 'auto',
  },
});
```
While format restriction exists at storage level, there's no server-side MIME type validation before the file reaches Cloudinary.

---

## 6. CORS Configuration — 🔴 CRITICAL

```javascript
// app.js:13
app.use(cors());  // WIDE OPEN — accepts requests from ANY origin
```

This allows any website to make authenticated requests to your API. Combined with cookie-based auth, this enables CSRF attacks from any domain.

**Remediation**:
```javascript
app.use(cors({
  origin: ['https://bimrely-frontend-nextjs.vercel.app'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));
```

---

## 7. Session Security

### 7.1 Weak Session Configuration — 🔴 HIGH

```javascript
app.use(session({
  secret: process.env.SESSION_SECRET || 'keyboard cat',  // Weak fallback
  resave: false,
  saveUninitialized: true,  // Creates sessions for unauthenticated users
  // Missing: secure, httpOnly, sameSite, maxAge, store
}));
```

**Missing**:
- `cookie.secure: true` (HTTPS-only)
- `cookie.httpOnly: true` (prevents JS access)
- `cookie.sameSite: 'strict'` (CSRF protection)
- `cookie.maxAge` (session timeout)
- No session store configured (defaults to in-memory, leaks memory)
- `saveUninitialized: true` creates unnecessary sessions

---

## 8. Rate Limiting Analysis

### Current Coverage

| Endpoint | Rate Limiter | Status |
|----------|-------------|--------|
| `POST /api/user/login-user` | `loginLimiter` (10 req/15min) | ✅ Applied |
| `POST /api/user/register-user` | `registerLimiter` (5 req/hour) | ✅ Applied |
| `GET /api/post/*` | None | ❌ Missing |
| `POST /api/post/*` | None | ❌ Missing |
| `PUT /api/post/*` | None | ❌ Missing |
| `DELETE /api/post/*` | None | ❌ Missing |
| `GET /api/agent/*` | None | ❌ Missing |
| `POST /api/agent/scrape*` | None | ❌ Missing (expensive puppeteer ops!) |
| `POST /api/post/run-prompt` | API key only | ⚠️ No rate limit on OpenAI proxy |

> [!WARNING]
> The scraping endpoints launch Puppeteer browsers with no rate limiting. An attacker could trigger hundreds of browser instances, causing memory exhaustion and potential DDoS of the server.

### Rate Limiter Key Generator Issue — 🟡 MEDIUM

```javascript
keyGenerator: (req) => `login:${req.body?.email || req.ip}`,
```
Using `req.body?.email` for rate limiting means an attacker can bypass rate limits by changing the email in the request body on each attempt (distributed brute-force).

---

## 9. Error Handling Security

### 9.1 Stack Traces Exposed in Production — 🔴 HIGH

```javascript
// Multiple places:
res.status(500).json({
  success: false,
  error: error.message,
  stack: error.stack  // ⚠️ Stack trace exposed to client!
});
```

Found in: [services/index.js](file:///e:/bimrley-backend/BR_Backend_server/services/index.js) debug routes.

### 9.2 Mongoose Error Objects Leaked — 🟡 MEDIUM

```javascript
res.status(500).json({ message: 'Error retrieving user profile', error });
// The raw Mongoose error object may contain internal schema details
```

### 9.3 Global Error Handler Exposes Details — 🟡 MEDIUM

```javascript
// app.js
app.use((err, req, res, next) => {
  console.error('🔴 Global Error:', err.message);
  res.status(500).json({ 
    success: false, 
    message: err.message  // Internal error messages exposed to client
  });
});
```

---

## 10. Dependency Security

### 10.1 Outdated Packages

| Package | Current | Risk |
|---------|---------|------|
| `express` | 4.19.2 | Known vulnerabilities in older 4.x |
| `openai` | 3.3.0 | Massively outdated (current is 4.x+) |
| `mongoose` | 7.2.0 | Several versions behind |
| `jsonwebtoken` | 9.0.0 | Check for updates |
| `puppeteer` | 24.29.1 | Recent but verify |

### 10.2 No `npm audit` in CI/CD — 🟡 MEDIUM

No evidence of automated dependency vulnerability scanning.

---

## 11. Data Protection Issues

### 11.1 User Password Potentially Cached in Redis — 🔴 HIGH

The old commented-out SignIn code cached the full user object (including password hash) in Redis:
```javascript
// Previously: Redis stored password hash
await redisClient.setEx(`user:${email}`, 3600, JSON.stringify(existUser));
```
The current code correctly strips the password before caching, but the previous version may have left cached passwords in Redis.

### 11.2 Token Cached in Redis Without Encryption — 🟡 MEDIUM

```javascript
await redisClient.setEx(tokenCacheKey, 3600, token);
// JWT tokens stored as plaintext in Redis
```

### 11.3 No Data Encryption at Rest — 🟡 MEDIUM

Sensitive fields like `accessToken`, `resetPasswordToken`, and social OAuth tokens are stored as plaintext in MongoDB.

---

## 12. Vercel Deployment Risks

### 12.1 Serverless Incompatibility with Persistent Connections — 🔴 HIGH

```javascript
// vercel.json routes ALL requests to index.js
"routes": [{ "src": "/(.*)", "dest": "/index.js" }]
```

**Issues**:
- Cron jobs (`node-cron`) won't work on Vercel (serverless = no persistent process)
- Redis connections may pool/exhaust on cold starts
- Puppeteer/scraping won't work on Vercel (binary not included, memory limits)
- Socket.io won't work on Vercel serverless
- Session store (in-memory) will be lost between invocations

### 12.2 No Security Headers — 🟡 MEDIUM

No Helmet.js or equivalent for security headers (X-Content-Type-Options, X-Frame-Options, HSTS, CSP).

---

## 13. Remediation Priority

### Immediate (24 hours) 🚨
1. **Rotate ALL credentials** listed in Section 2
2. Move all secrets to environment variables
3. Remove `.env` from Git history (use `git filter-branch` or BFG)
4. Fix CORS to whitelist only the frontend domain
5. Fix auth middleware order on profile picture upload

### Short-term (1 week) ⚡
1. Implement ownership checks on all update/delete operations
2. Add input validation (Joi/Zod) to all endpoints
3. Fix JWT secret consistency (single source of truth)
4. Add token expiry to all JWT signing calls
5. Add Helmet.js for security headers
6. Sanitize all user inputs before database storage

### Medium-term (2-4 weeks) 🔧
1. Add rate limiting to all API endpoints
2. Implement proper session configuration
3. Add NoSQL injection protection (mongo-sanitize)
4. Add structured logging (don't log sensitive data)
5. Add Content Security Policy headers
6. Implement token blacklisting for logout

### Long-term (1-2 months) 🏗️
1. Implement RBAC (Role-Based Access Control)
2. Add API versioning
3. Add security scanning to CI/CD
4. Implement request signing for internal services
5. Add data encryption at rest for sensitive fields
6. Security penetration testing
