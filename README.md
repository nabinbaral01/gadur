# Gadur website

Plain HTML, CSS and JS. No build step. Hosts on Vercel as a static site.

## Files

| File | What it is |
|---|---|
| `index.html` | Page layout |
| `content.js` | **All text, team, services, contact details.** Edited by the admin page. |
| `render.js` | Fills the page from `content.js` |
| `style.css` | Design, light and dark mode colours at the top |
| `script.js` | Menu, light/dark switch, contact form |
| `images/` | Logo (`logo-black.png` for light mode, `logo-white.png` for dark mode), favicon |
| `admin/` | Admin page to edit the content |
| `api/` | Server code for admin login and publishing (runs on Vercel) |
| `data/admin.json` | Admin users with hashed passwords (created automatically, never public) |
| `demo/hydropower/` | Sample hydropower client website |
| `theme1/`, `theme2/` | Old design drafts (can be deleted) |

## Admin page

Open `/admin` (for example `https://gadur.vercel.app/admin`) and sign in with your
**username and password**.

- **Dashboard**: counts, publishing status, sections with unpublished changes, quick actions.
- **Website content** pages: General, Hero, About, Services, Our work, Gallery,
  Why choose us, Team, Call to action, Contact.
- **Photos**: drag and drop or click to upload. Gallery takes many photos at once.
- **Preview** beside the editor; **Publish** (or Ctrl+S) puts changes live in about 1 minute.
- **Settings**: change your name, username and password; add or remove admin users.

### One-time setup on Vercel

1. Create a GitHub **fine-grained token**: GitHub → Settings → Developer settings →
   Fine-grained tokens → Generate. Repository access: only this website's repository.
   Permissions: **Contents: Read and write**. Copy the token.
2. In Vercel: Project → Settings → **Environment Variables**, add:

   | Name | Value |
   |---|---|
   | `GITHUB_TOKEN` | the token from step 1 |
   | `GITHUB_REPO` | `your-github-name/your-repo-name` |
   | `GITHUB_BRANCH` | `main` (optional) |
   | `SESSION_SECRET` | any long random text (40+ characters) |
   | `ADMIN_USERNAME` | your first username, e.g. `admin` |
   | `ADMIN_PASSWORD` | your first password |

3. Redeploy (Deployments → ⋯ → Redeploy).
4. Open `/admin`, sign in, then go to **Settings → Change password** right away.
   After that, `ADMIN_PASSWORD` is no longer used.

### Forgot password?

- Another admin can remove your account and add it again with a new password, or
- Delete the file `data/admin.json` in GitHub. Sign-in then goes back to
  `ADMIN_USERNAME` / `ADMIN_PASSWORD` from Vercel (all other users are removed too).

### Security notes

- Passwords are stored hashed (scrypt), never as plain text.
- The GitHub token lives only in Vercel, never in the browser.
- Login sessions last 7 days. Changing a password signs out that user's other devices.
- Keep the GitHub repository **private** if possible.
- Without signing in ("Continue without signing in") you can only edit and download
  `content.js`, which is useful on your own computer.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. On vercel.com: **Add New → Project**, choose the repository, click **Deploy** (no settings needed).
3. Add your own domain in the Vercel project settings if you have one.
