# Publishing changes to preritayadav.com

The exact steps, for a developer or for Claude. The [README](../README.md) explains the same in plain language.

There are two ways. Pick the one you like, and switch whenever you want.

| | From your computer | From GitHub |
|---|---|---|
| **How** | Run `bun run deploy` | Every change on `main` goes live by itself |
| **Good for** | Deciding exactly when something goes live | Editing on GitHub, without installing anything |
| **Set up** | Works today, after the steps below | **Off for now.** Turn it on with the steps in part 2 |

You need access to two things: this GitHub repository, and the Cloudflare account that owns the site.

## 1. From your computer

### Once, on a new computer

1. Install [Node.js](https://nodejs.org) (version 24), [Bun](https://bun.sh) (version 1.5 or newer), Git and the [GitHub CLI](https://cli.github.com).
2. Open the Terminal app and get the code:

   ```bash
   gh auth login   # or any other way to sign in to GitHub: needed to save changes
   git clone https://github.com/jaipandya/preritayadav.com.git
   cd preritayadav.com
   bun install
   ```

3. Sign in to Cloudflare:

   ```bash
   bunx cf auth login
   ```

   A browser page opens. Sign in with your own Cloudflare login. If it lists several accounts, tick the one that owns the site.

### Every time

1. Get the latest version, so you do not undo someone else's change:

   ```bash
   git checkout main
   git pull
   bun install
   ```

2. Make your change and look at it. `bun dev` shows the site at the address it prints, and updates while you edit. Most text is in the files in `lib/` that end in `Content.ts`, and the case studies are in `lib/workData.ts`.

3. Publish it:

   ```bash
   bun run deploy
   ```

   This checks the code, runs the tests, builds the site and uploads it. If a check fails, nothing is published. It is live about a minute later at https://preritayadav.com.

4. Save the change to GitHub, so the next person starts from it:

   ```bash
   git add -A
   git commit -m "Say what you changed"
   git push
   ```

## 2. From GitHub

With this on, a change on `main` publishes itself, and so does an edit made on github.com. It is free for a site this size.

### Turn it on

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in Cloudflare and choose **preritayadav-com**.
2. Go to **Settings**, then **Builds**, and select **Connect**.
3. Choose **GitHub** and this repository. The repository belongs to `jaipandya`, so that GitHub account has to approve the connection the first time.
4. Fill in:

   | Setting | Value |
   |---|---|
   | Git branch | `main` |
   | Build command | `bun run check && bun test && bun run build` |
   | Deploy command | `bunx cf deploy ./dist` |
   | Builds for other branches | Off |

5. Save, then push a small change and watch it under **Deployments**.

### Edit a page on github.com

1. Open the file, for example `lib/aboutContent.ts`, and select the pencil.
2. Change the text between the quotes, then **Commit changes**.
3. Wait for the green tick next to the commit. A red cross means a check failed and the live site has not changed.

### Turn it off

The same **Builds** page has **Disconnect**. `bun run deploy` keeps working either way.

## If something goes wrong

- **The new version is broken.** In Cloudflare, open **preritayadav-com**, then **Deployments**. Find the last good version and choose **Rollback**. It takes a few seconds.
- **"Authentication error" when deploying.** Run `bunx cf auth login --force` and tick the account that owns the site.
- **A change does not show.** Reload the page. If the canvas still looks old, press **Reset** in its toolbar: the canvas keeps your own edits in your browser.
- **A test fails.** The message names the file and what it expected. The checks can also be run on GitHub: **Actions**, **Checks**, **Run workflow**.
