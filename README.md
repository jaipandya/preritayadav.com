# preritayadav.com

This is everything behind [preritayadav.com](https://preritayadav.com): the words, the pictures, the drawings and the code that turns them into a website.

You do not need to know how to code to change it. You talk to Claude, Claude does the technical part, and you decide what goes live. This page explains how it all fits together, so that you always know what is happening.

- [How it works](#how-it-works)
- [Set up your computer, once](#set-up-your-computer-once)
- [Change something](#change-something)
- [Publish it](#publish-it)
- [Undo something](#undo-something)
- [When something looks wrong](#when-something-looks-wrong)
- [Words you will hear](#words-you-will-hear)

## How it works

Think of a design file, its version history, and a printed poster on a wall.

```
  Your computer              GitHub                     Cloudflare
  ─────────────              ──────                     ──────────
  The file you have open  →  The shared file, with   →  The poster on the wall
                             its version history
  Change things safely.      Keeps every version.       What the world sees
  Nobody else sees it.       Shared with Jai.           at preritayadav.com
```

- **Your computer** has a full copy of the site. You can try anything here. It is like duplicating a page in Figma to play with an idea.
- **GitHub** is the shared original, with its whole history. Saving a version there is like naming a version in Figma: anyone can go back to it. Saving here does **not** change the live website.
- **Cloudflare** shows the finished site to visitors, fast, all over the world. Publishing is like exporting the final design and hanging it up. It only changes when you publish.

So a change goes through three moments: **you try it, you save it, you publish it.** Nothing goes live by accident.

### One set of words, two websites

The site exists twice, and both take their words from the same place:

- **The sketch** is what visitors see first: the hand-drawn canvas they can pan, draw on and play with.
- **The rendered site** is the clean, finished version they get after pressing **Build**.

It works like a component in Figma. The words are the main component, and the two sites are instances of it. Change the words once and both update.

### Editing on the canvas is only for you

You can double click text on the live canvas and change it. That is part of the fun of the site, and every visitor can do it, but the change stays **in that one browser**. To change the site for everyone, ask Claude.

## Set up your computer, once

You need three things. The first two are accounts you already have.

1. **GitHub**, where the shared original lives. Your account can already edit it.
2. **Cloudflare**, which shows the site to the world. It is your account.
3. **Claude**, with Claude Code, on your computer.

Then open Claude Code, choose a folder where you keep your projects, and paste this:

> Set up my portfolio site on this computer. The code is at https://github.com/jaipandya/preritayadav.com. Follow docs/deploying.md in it. Install whatever is missing, help me sign in to GitHub and Cloudflare, then show me the site running on my computer. I am a designer, not a developer, so explain each step in plain words. Do not publish anything.

Claude asks for permission as it goes, and opens a browser window when you need to sign in. At the end you have a private copy of the site that only you can see.

From then on, always open Claude Code in the `preritayadav.com` folder. It reads the house rules of this project there.

### The same setup by hand

Claude does all of this for you. It is here so that you can see what happens, or do it yourself in the Terminal app.

1. Install [Node.js](https://nodejs.org) (version 24), [Bun](https://bun.sh) (version 1.5 or newer), [Git](https://git-scm.com) and the [GitHub CLI](https://cli.github.com). These are the tools that build the site and talk to GitHub.
2. Sign in to GitHub and get your copy of the site:

   ```bash
   gh auth login
   gh repo clone jaipandya/preritayadav.com
   cd preritayadav.com
   bun install
   ```

3. Sign in to Cloudflare. `cf` is Cloudflare's own tool, and it came with the step above:

   ```bash
   bunx cf auth login
   ```

   A browser window opens. Sign in with the Cloudflare account that owns the site, and approve. You do this once per computer.

4. Check that it worked. Your account should be in the list:

   ```bash
   bunx cf auth whoami
   ```

The three commands you would use after that:

| Command | What it does |
|---|---|
| `bun dev` | Shows your private preview |
| `git pull` | Gets the latest version from GitHub |
| `bun run deploy` | Checks the site and publishes it to Cloudflare. **This changes the live site** |

There is no Cloudflare address or key to fill in: the project already knows which account it belongs to. [docs/deploying.md](docs/deploying.md) has more detail.

## Change something

Say what you want the way you would brief another designer. Name the page, and say what it should say or look like. Screenshots help.

**Words**

> On the About page, change the last paragraph to: "..."

> The Fitpass case study tagline feels flat. Suggest three options before you change anything.

**Pictures**

> Replace the second screenshot in the Epic case study with the file new-explore.png on my desktop.

**A new case study**

> I want to add a case study. Ask me for everything you need, one question at a time.

**Design**

> On a phone, the space above "Featured work" feels tight. Show me it with more room.

Claude makes the change on your computer and gives you a link that starts with `http://localhost`. That is your private preview. Look at it on a wide window and a narrow one, and keep going back and forth until you like it.

If the canvas still shows the old text in your preview, press **Reset** in its toolbar. Your browser remembers a canvas you have touched.

## Publish it

When you are happy, say:

> Publish this.

Claude then does four things:

1. **Checks it.** More than a hundred small automatic tests look for mistakes, such as text that would show on one version of the site and not on the other. If one fails, everything stops and the live site stays as it was.
2. **Saves it** to GitHub, with a note about what changed.
3. **Publishes it** to Cloudflare.
4. **Looks at the live site** to make sure the change is there.

It takes a few minutes. Then open [preritayadav.com](https://preritayadav.com) and see for yourself.

You can also stop halfway. "Save this but do not publish it" keeps it on GitHub for later, or for Jai to look at.

## Undo something

Every published version is kept, so you can always go back.

> The site looked better before my last change. Put the previous version back.

If you are in a hurry and Claude is not around, you can do it in Cloudflare yourself:

1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com) and open **Workers & Pages**, then **preritayadav-com**.
2. Open **Deployments**. It is the list of everything that was ever published.
3. Find the last good one and choose **Rollback**.

Tell Claude afterwards, so that the saved version on GitHub matches what is live.

## When something looks wrong

| What you see | What to do |
|---|---|
| Your change is not on the live site | Ask Claude "Is my last change published?" Saving and publishing are two steps |
| The canvas shows old text | Press **Reset** in its toolbar. Your browser kept your own version |
| Claude says a check failed | Nothing went live. Ask "What does it mean, and can you fix it?" |
| Claude asks you to sign in again | Normal. Sign in with your own account in the window that opens |
| A red cross next to a version on GitHub | The automatic checks found a problem. Show it to Claude |
| The whole site is down | Tell Claude, and Jai |

A good question at any time: **"What have I changed that is not live yet?"**

## Good to know

- **What it costs.** Showing the site is free on Cloudflare's free plan. The domain name is renewed every year at Namecheap.
- **How many people visit.** Sign in at [dash.cloudflare.com](https://dash.cloudflare.com) and open **Web Analytics**. It shows visits, popular pages and where people came from. It uses no cookies, so the site needs no cookie banner.
- **Your email.** Anything sent to hello@preritayadav.com lands in your Gmail. Replies go out from your Gmail address.
- **Anyone can read this repository.** Do not put private things in it, such as a client's confidential work or a password.
- **Publishing by itself.** The site can also publish every time a version is saved to GitHub. It is off, so that you decide. If you would like it, tell Claude: "Set up automatic publishing, as described in docs/deploying.md."

## Words you will hear

| Word | What it means |
|---|---|
| **Repository**, repo | The project folder with its whole history. This one |
| **Commit** | A saved version, with a note about what changed |
| **Push** | Send your saved versions to GitHub |
| **Pull** | Get the latest versions from GitHub |
| **Main** | The official version of the file. Everything published comes from it |
| **Branch** | A copy to try something big, like a branch in Figma |
| **Localhost** | The private preview on your own computer |
| **Build** | Turn the words, pictures and code into finished web pages, like an export |
| **Deploy** | Publish |
| **Domain, DNS** | The address of the site, and the address book that says where it lives. Best left alone |

## For developers

[docs/technical.md](docs/technical.md) explains how the site is built, [docs/deploying.md](docs/deploying.md) how to publish it, and [CLAUDE.md](CLAUDE.md) the rules for changes.
