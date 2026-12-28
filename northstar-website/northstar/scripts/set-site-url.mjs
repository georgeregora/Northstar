// Netlify sets URL to the site's address. Put it into canonical links, social tags and the sitemap.
import { readdir, readFile, writeFile } from 'node:fs/promises';

const PLACEHOLDER = 'https://northstar-demo.netlify.app';
const url = (process.env.URL || '').replace(/\/$/, '');
if (!process.env.NETLIFY || !url) {
  console.log('Not a Netlify build; addresses left as they are.');
} else {
  const dir = new URL('../public/', import.meta.url);
  for (const file of await readdir(dir)) {
    if (!/\.(html|xml|txt)$/.test(file)) continue;
    const target = new URL(file, dir);
    const text = await readFile(target, 'utf8');
    if (text.includes(PLACEHOLDER)) await writeFile(target, text.replaceAll(PLACEHOLDER, url));
  }
  console.log(`Site address set to ${url}`);
}
