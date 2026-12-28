# Northstar Heating & Air — portfolio demo

A nine-page static website with two working forms. **Northstar is a fictional company.** The phone number,
email address, testimonials and projects are sample content, and every image is a 3D render.

## Folders

| Path | What it is |
| --- | --- |
| `public/` | The website (HTML, CSS, JS, images, fonts) |
| `netlify/functions/submit.mjs` | Receives, checks and stores both forms |
| `netlify/functions/purge.mjs` | Runs daily and deletes entries older than 30 days |
| `public/js/rules.js` | Validation rules shared by browser and server |
| `public/js/zips.js` | Sample ZIP list used by the ZIP check |
| `scripts/` | Local server and a build step that sets the site address |
| `tests/` | Backend tests |
| `netlify.toml` | Netlify build settings and security headers |

## Run on your computer

Needs Node.js 20 or newer.

```
npm install
npm run dev      # http://localhost:8888
npm test
```

Locally, form entries are saved in `.local-data/`. The request limit only applies on Netlify.
If you open the HTML files by double-clicking, fonts, forms and the ZIP check will not work; use `npm run dev`.

## Put it online

**Do not use drag-and-drop.** Netlify's drag-and-drop does not run functions, so the forms would not work.
No API keys and no environment variables are needed.

### Option A: through GitHub (no command line)

1. Create a free GitHub account and a new repository.
2. Choose "uploading an existing file" and drag in **the contents** of this folder
   (`public`, `netlify`, `scripts`, `tests`, `netlify.toml`, `package.json`, `package-lock.json`).
3. Create a free Netlify account. Choose **Add new project > Import an existing project > GitHub**.
4. Pick the repository. The settings are read from `netlify.toml`, so change nothing. Select **Deploy**.

### Option B: command line

```
npm install
npx netlify-cli login
npx netlify-cli deploy --build --prod
```

## Read the form entries

Netlify dashboard > your project > **Blobs** > store `submissions`. Folders `request` and `contact`.
Entries can be opened, downloaded and deleted there. No email is sent when a form arrives.

## Check the live site

1. Send the request form with made-up details. You should see a reference such as `NS-1A2B3C4D`.
2. Find the same reference in Blobs.
3. Send the contact form and check it too.
4. Open Service Areas. The Google Map should load; choose a city and try ZIP `75201` and `99999`.
5. In the dashboard under **Functions**, confirm `submit` and `purge` are listed, and that `purge` is scheduled.
6. Send the form more than 8 times within a minute. Netlify should answer "Too many attempts".
7. Open the site on a phone and try the menu.

## Before any real business uses it

- Replace the phone, email, testimonials, projects and renders with real, permitted content.
- Add the real licence number and insurance details, only if true.
- Replace the sample ZIP list with the real service area.
- Set up a notification so new enquiries are seen, and rewrite the privacy policy (get it reviewed).
- Remove the demo notices and the `noindex` tag, and add structured data.

## Credits

Fonts: Manrope and DM Sans (SIL Open Font License, in `public/assets/fonts/`). GSAP under its own standard licence.
ZIP list generated from the `zipcodes` npm package (BSD); not checked against USPS.
