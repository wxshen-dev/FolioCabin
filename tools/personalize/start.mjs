import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { personalize } from './build.mjs';

// A fresh checkout can show a real example without seeding a personal brief.
// An invalid personal brief must surface its error, never silently show a demo.
const demo = !existsSync('my-portfolio/brief.json');
try {
  const { target } = personalize({ demo });
  console.log(demo ? 'Fictional example · Jun Park' : 'Your personal portfolio');
  console.log('Open', pathToFileURL(join(target, 'index.html')).href);
  if (demo)
    console.log(
      'To make your own, open this folder in Codex, attach a resume and describe a room. See docs/ai-customization.md.',
    );
} catch (error) {
  console.error('FolioCabin:', error.message);
  process.exitCode = 1;
}
