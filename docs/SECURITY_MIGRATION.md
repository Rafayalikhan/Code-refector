# 🛡️ SECURITY MIGRATION & ROTATION PROTOCOL

This document defines the post-cleanup security tasks, credential rotation checklist, and strategies for scrubbing Git history to protect BIMrely's credentials from leaks.

---

## 1. Rotated Secrets Checklist

Because several credentials were previously hardcoded in source files and committed to Git, **they must all be rotated immediately in production**. Changing the codebase to use `process.env` does not protect against credentials already committed to Git history.

Perform the following rotations:

- [ ] **MongoDB URI Credentials**:
  *   Rotate the password for Mongoose database user `rehan` or generate a new user profile in MongoDB Atlas.
  *   Revoke any active IP whitelist policies that are not strictly necessary.
- [ ] **Google OAuth Client Secret**:
  *   Navigate to the Google Cloud Console → API & Services → Credentials.
  *   Select the client ID `458657353939-...` and click **Reset Secret**.
  *   Update the corresponding environment variable immediately.
- [ ] **LinkedIn OAuth Client Secret**:
  *   Navigate to the LinkedIn Developer Portal → Credentials.
  *   Reset the secret for Client ID `78wp5tgmqcpdlc`.
- [ ] **OpenAI API Key**:
  *   Navigate to the OpenAI Platform Portal → API Keys.
  *   Revoke key `sk-proj-BP6lV62Z...` immediately and generate a new key.
- [ ] **Resend API Key**:
  *   Access the Resend Dashboard → API Keys.
  *   Delete key `re_CD2UZ1p2_3zs51dtx3PH64jdJ2rg7MZQK` and generate a replacement.
- [ ] **Cloudinary API Secret**:
  *   Go to the Cloudinary Dashboard → Settings → Security.
  *   Generate a new API Secret and invalidate the previous one.
- [ ] **Gmail SMTP Passwords**:
  *   Access your Gmail Account Settings → Security → App Passwords.
  *   Delete App Password `vqinqhvyrujhppxk` and generate a new App Password for nodemailer.

---

## 2. GitHub Push Protection Explanation

GitHub and GitLab offer automated scanning mechanisms to prevent accidental leaks before commits are pushed.
*   **How it Works**: GitHub checks commits against known entropy patterns (e.g. AWS keys, Stripe keys, OpenAI keys, Slack webhooks).
*   **Enabling Push Protection**:
    1.  Navigate to your GitHub Repository → **Settings**.
    2.  Click **Code security and analysis** on the left menu.
    3.  Find **Secret scanning** and click **Enable**.
    4.  Toggle **Push protection** to **Enabled**.
*   **Action Plan**: With push protection active, any developer attempting to push code containing a secret will have their push rejected until they completely remove the secret.

---

## 3. Git History Cleanup Strategy

Simply deleting secrets in a new commit leaves them readable in Git's historical logs. You must rewrite Git history to scrub these keys entirely.

### 3.1 Recommended Tool: BFG Repo-Cleaner
The BFG Repo-Cleaner is a faster and simpler alternative to `git filter-branch` for removing private data.

### 3.2 Cleaning Strategy Step-by-Step
1.  **Backup the Repository**:
    Create a complete backup duplicate of your repository local clone before proceeding.
2.  **Download BFG**:
    Install BFG via homebrew or download the `.jar` executable.
3.  **Create a Secrets Text File**:
    Write down the exact raw secrets you want to remove into a private text file `secrets.txt` (one per line). **Ensure this file is never committed!**
4.  **Run BFG**:
    ```bash
    bfg --replace-text secrets.txt my-repo.git
    ```
    This tool will scan all commits, branches, and tags, replacing every occurrence of the secrets listed in `secrets.txt` with `***REMOVED***`.
5.  **Prune and Purge**:
    ```bash
    git reflog expire --expire=now --all && git gc --prune=now --aggressive
    ```
6.  **Force Push**:
    Force push the updated history back to the remote origin:
    ```bash
    git push --force --all
    git push --force --tags
    ```
7.  **Alert Developers**:
    All developers working on the repository must delete their local clones and re-clone the repository to avoid re-introducing the old dirty history.

---

## 4. Environment Variable Standards

1.  **Name Capitalization**: All environment variables must be uppercase using snake_case syntax (e.g. `JWT_SECRET`, `MONGO_URI`).
2.  **No Default Secret Fallbacks**: Fallbacks like `process.env.JWT_SECRET || "SECRET"` are strictly prohibited in the codebase. All variables must be strictly validated at application startup using `config/env.js`.
3.  **Local vs Production**: Always use local URLs (`http://localhost:3000`) in `.env.local` and configure secure, HTTPS URLs in production dashboards.
