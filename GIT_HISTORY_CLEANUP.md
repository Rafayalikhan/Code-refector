# 🧹 GIT HISTORY SECRETS CLEANUP PLAYBOOK

Because secrets were previously committed to version control, **they are permanently recorded in your Git history**. Simply deleting them in a new commit is NOT sufficient, as anyone with access to the repository can view them in the git log.

This guide details two enterprise-grade options to scrub these secrets completely from your repository's entire commit history.

---

## ⚠️ CRITICAL PRE-REQUISITES

Before starting any history rewriting, you MUST:
1.  **Coordinate with the Team**: Rewriting history changes commit hashes (`SHAs`). Any developer with a local clone will have a mismatched history and must do a fresh clone after this is done.
2.  **Generate a Secrets List**: Identify the exact credentials that were committed so you can pass them to the cleaning tools.
3.  **Rotate All Credentials**: Regardless of history cleanup, assume these credentials have been compromised and rotate them in production immediately.

---

## METHOD A: BFG Repo-Cleaner (Recommended - Simplest & Fastest)

The **BFG Repo-Cleaner** is a faster, simpler alternative to `git filter-branch` for removing private data from Git history.

### Step 1: Install BFG
- **macOS (via Homebrew)**:
  ```bash
  brew install bfg
  ```
- **Windows / Linux**: Download the `.jar` file from [https://rtyley.github.io/bfg-repo-cleaner/](https://rtyley.github.io/bfg-repo-cleaner/) (requires Java).

### Step 2: Clone a Fresh Bare Copy of the Repository
A bare repository is a copy that only contains the git database, not the active working files:
```bash
git clone --mirror git@github.com:your-organization/BR_Backend_server.git
```

### Step 3: Create a Secrets File
Create a plain-text file `secrets.txt` (outside your git repository directories) containing the exact raw secrets you want to remove, one per line:
```text
mongodb+srv://rehan:6dwUyJ11leAu4enZ@cluster0.2joqm.mongodb.net/mern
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
WPL_AP1.CRuOmRS7taxeaOdp.OafIpQ==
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
re_CD2UZ1p2_3zs51dtx3PH64jdJ2rg7MZQK
vqinqhvyrujhppxk
```
*(Save this file securely and delete it as soon as the cleanup is complete).*

### Step 4: Run the BFG Cleaner
Run the BFG tool, referencing your bare git directory and the secrets file:
```bash
bfg --replace-text secrets.txt BR_Backend_server.git
```
This replaces every instance of the listed strings across every commit, branch, and tag with `***REMOVED***`.

### Step 5: Prune and Garbage Collect
Enter the bare repository directory and completely purge the old commit objects from Git's internal caches:
```bash
cd BR_Backend_server.git
git reflog expire --expire=now --all && git gc --prune=now --aggressive
```

### Step 6: Force Push to GitHub
Force push the cleaned history back to your repository remote origin:
```bash
git push --force
```

---

## METHOD B: Git-Filter-Repo (Modern Git Standard)

If you have Python installed, `git-filter-repo` is the official modern replacement for `git filter-branch`.

### Step 1: Install Git-Filter-Repo
```bash
pip install git-filter-repo
```

### Step 2: Create a Replacements File
Create a `replacements.txt` mapping each secret to `***REMOVED***`:
```text
mongodb+srv://rehan:6dwUyJ11leAu4enZ@cluster0.2joqm.mongodb.net/mern==>***REMOVED***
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==>***REMOVED***
WPL_AP1.CRuOmRS7taxeaOdp.OafIpQ==>***REMOVED***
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==>***REMOVED***
re_CD2UZ1p2_3zs51dtx3PH64jdJ2rg7MZQK==>***REMOVED***
vqinqhvyrujhppxk==>***REMOVED***
```

### Step 3: Run Git-Filter-Repo
In a normal fresh clone of your repository (make sure you have committed or stashed all changes):
```bash
git filter-repo --replace-text replacements.txt --force
```

### Step 4: Re-add Origin and Force Push
Because `git-filter-repo` removes remote origins as a safety measure to prevent accidental pushes:
```bash
git remote add origin git@github.com:your-organization/BR_Backend_server.git
git push --force --all
git push --force --tags
```

---

## 🔒 PREVENT FUTURE LEAKS: GITHUB PUSH PROTECTION

To ensure secrets are never committed again, configure **GitHub Secret Scanning & Push Protection**:
1.  Go to your GitHub Repository -> **Settings**.
2.  Click **Code security and analysis** under the Security section.
3.  Click **Enable** next to **Secret scanning**.
4.  Check **Push protection** and click **Enable**.

With this active, if an engineer attempts to commit a secret, GitHub's pre-receive hook will block the push and display a warning detailing exactly which file and line contains the credential, keeping your main branch secure.
