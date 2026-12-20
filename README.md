# Ahmed & Neha: A Sky Full of Stars

The engagement web invite: an envelope with a pink wax seal and music, falling petals, a starry-night section, countdown, venue, schedule, FAQ, RSVP and a Shukriya ending. Ready for **GitHub + Vercel**, with no packages to install.

```
├── public/           the invite itself (HTML, CSS, JS, photos, music)
│   └── content.js    ← ALL wording: names, date, venue, schedule, FAQ, phone numbers
├── api/rsvp.js       saves a guest's reply        (Vercel function)
├── api/admin.js      the family's RSVP dashboard  (Vercel function)
├── lib/              shared code: database, checks, admin page, calendar file
├── scripts/build.mjs Vercel runs this: copies public/ → dist/ and fills in the site address
├── vercel.json       Vercel settings (build, /admin address, headers)
└── server.js         optional: run it on your own computer
```

---

## Put it online (about 15 minutes, all free)

### 1. Upload to GitHub
1. Sign in at **github.com** and click **New repository**. Name it e.g. `ahmed-neha-invite`, choose **Private**, and click **Create repository**.
2. On the next page, click **uploading an existing file**.
3. Unzip this folder on your computer, open it, select **everything inside it** (including `vercel.json`) and drag it all onto the GitHub page. Then click **Commit changes**.
   - Upload the *contents* of the folder, so `vercel.json` and `package.json` sit at the top level of the repository, not inside a sub-folder.
   - On a Mac, files starting with a dot (`.gitignore`, `.env.example`) are hidden. They're optional, so it doesn't matter if they're left out.

### 2. Deploy on Vercel
1. Go to **vercel.com** and sign up with your GitHub account.
2. Click **Add New… → Project** and **Import** your `ahmed-neha-invite` repository.
3. Leave every setting as it is (`vercel.json` takes care of them) and click **Deploy**.

After about a minute you get a link like `https://ahmed-neha-invite.vercel.app`. The invite already works, but replies can't be saved until steps 3 and 4 are done.

### 3. Connect the database (stores the RSVPs)
1. In your Vercel project, open the **Storage** tab and click **Create Database** (or **Browse Marketplace**).
2. Choose **Upstash → Redis** (the free plan is plenty) and pick a region close to Pakistan, such as Mumbai.
3. Connect it to this project. Vercel adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` settings for you.

### 4. Set the admin password
1. Go to **Settings → Environment Variables**.
2. Add `ADMIN_PASSWORD` with a long password of your choice.
3. Optional: add `ADMIN_USER` (the default user name is `family`).

### 5. Redeploy
Open **Deployments**, click **⋯** on the latest one, then **Redeploy**. New settings only take effect after a redeploy.

### 6. Check it
- Open your link on your phone, tap the seal and send a test RSVP.
- Open `your-link/admin` and sign in as **family** with your password. You'll see the reply, the totals and an **Export CSV** button.
- Paste the link into a WhatsApp chat to yourself to check the preview card.

**Custom domain (optional):** add one under **Settings → Domains**, then redeploy so the WhatsApp preview uses it.

---

## Changing things later

Edit the file on GitHub (open it, click the ✏️ pencil, then **Commit changes**). Vercel redeploys automatically within a minute.

- **Wording, schedule, FAQ, phone numbers:** `public/content.js`.
- **Shoaib Balagamwala's number:** it's a placeholder and stays hidden until you replace `0300-0000000` with the real number and delete `placeholder: true`.
- **Music:** replace `public/assets/music/invite-music.mp3` with your own mp3, keeping the same name. To cut your favourite 30 seconds first, run `./scripts/trim-music.sh your-song.mp3 2:41` on a computer with ffmpeg installed.
- **Guest maximum:** `maxGuests` in `content.js` (currently 6).

## Notes
- **Link preview:** WhatsApp caches previews. If you shared the link before it was finished, add `?v=2` to the end of the link.
- **Spam protection:** a hidden trap field, a check against instant submissions, and at most 10 replies per connection every 10 minutes. The server checks every field.
- **Clearing test replies before you send the invite:** in Vercel, open **Storage → your Upstash database → Open in Upstash → Data Browser** and delete the key `engagement:rsvps`.

## Try it on your own computer (optional)
You need Node.js 18 or newer.
```bash
cp .env.example .env     # set ADMIN_PASSWORD inside
npm start                # http://localhost:3000, admin at /admin
```
Locally, replies are saved to `data/rsvps.json`.
