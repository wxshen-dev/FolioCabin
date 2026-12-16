import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { buildSite } from '../site/build.mjs';
import { loadBrief } from './brief.mjs';
import { verifyPreview } from './verify.mjs';

export function personalize({
  demo = false,
  webOnly = false,
  base,
  profile = demo ? 'examples/first' : 'my-portfolio',
  dist,
} = {}) {
  if (!existsSync(join(profile, 'brief.json'))) {
    throw Error(
      'No brief.json in ' +
        profile +
        '. Open this folder in Codex, attach your resume and describe a room. To try the example without a brief, run npm start.',
    );
  }
  const out = (demo ? 'first' : 'mine') + (webOnly ? '-web' : '');
  return buildSite({
    studio: true,
    profile,
    out,
    dist,
    webOnly,
    base,
    readProfile: (folder, path) => loadBrief(folder, path, demo),
    verify: (folder) => verifyPreview(folder, webOnly),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({
      options: { demo: { type: 'boolean' }, 'web-only': { type: 'boolean' }, base: { type: 'string' } },
    });
    const { target, pages, media } = personalize({ ...values, webOnly: values['web-only'] });
    console.log('Verified', pages, 'pages and their local links,', media, 'profile images.');
    if (values['web-only']) console.log('Hosting directory:', target);
    else console.log('Open', pathToFileURL(join(target, 'index.html')).href);
    console.log('Check the wording, public links and contact details before sharing. Nothing was published.');
  } catch (e) {
    console.error('FolioCabin:', e.message);
    process.exitCode = 1;
  }
}
