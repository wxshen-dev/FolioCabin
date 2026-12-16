import assert from 'node:assert/strict';

// Shared CI runners can use software rendering for the first WebGL frame.
const sceneTimeout = process.env.CI === 'true' ? 60000 : 15000;

export const ready = (page, id = 'room') =>
  page.waitForSelector('body[data-ready][data-settled="' + id + '"]', { timeout: sceneTimeout });

// Check the rendered liquid, not just the route. Both the shoulder and the
// braid can hide a mug that still projects inside the canvas.
export async function checkCoffee(page) {
  await page.click('#coffee');
  await ready(page, 'screen');
  assert.equal(await page.getAttribute('#coffee', 'aria-pressed'), 'true');
  const frame = await page.locator('#scene').screenshot();
  const visible = await page.evaluate(
    async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 200;
      canvas.height = 150;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 200, 150);
      const pixels = ctx.getImageData(128, 91, 30, 23).data;
      let coffee = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2];
        if (r > 70 && r < 175 && r > 1.65 * g && g > 1.13 * b) coffee++;
      }
      return coffee;
    },
    'data:image/png;base64,' + frame.toString('base64'),
  );
  assert.ok(visible > 36, 'Coffee is obscured in the close-up: ' + visible);
}
