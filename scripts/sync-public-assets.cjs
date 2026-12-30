const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  if (process.env.VERCEL !== '1' && !process.env.SITE_ASSETS_URL) return;
  const source = process.env.SITE_ASSETS_URL || process.env.STRAPI_URL;
  if (!source) throw new Error('Configure SITE_ASSETS_URL or STRAPI_URL before building.');
  const origin = new URL(source);
  if (origin.protocol !== 'https:' || origin.username || origin.password) {
    throw new Error('The static asset origin must use HTTPS without credentials.');
  }
  const response = await fetch(new URL('/site-assets-manifest.json', origin), {
    redirect: 'error', signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error('The static asset manifest is unavailable.');
  const manifest = await response.json();
  if (manifest.version !== 1 || !Array.isArray(manifest.files) ||
      !manifest.files.length || manifest.files.length > 256) {
    throw new Error('Invalid static asset manifest.');
  }
  const seen = new Set();
  let total = 0;
  for (const file of manifest.files) {
    if (typeof file.path !== 'string' ||
        !(file.path === 'favicon.ico' || /^images\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mov)$/.test(file.path)) ||
        file.path.split('/').some(part => !part || part === '.' || part === '..') ||
        seen.has(file.path) || !Number.isSafeInteger(file.size) || file.size < 1 ||
        file.size > 50 * 1024 * 1024 || !/^[a-f0-9]{64}$/.test(file.sha256)) {
      throw new Error('Invalid static asset entry.');
    }
    seen.add(file.path);
    total += file.size;
  }
  if (total > 100 * 1024 * 1024) throw new Error('Static assets exceed the build size limit.');

  const queue = [...manifest.files];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let file; (file = queue.shift());) {
      const result = await fetch(new URL('/' + file.path, origin), {
        redirect: 'error', signal: AbortSignal.timeout(60000),
      });
      if (!result.ok || Number(result.headers.get('content-length')) !== file.size) {
        throw new Error('A required static asset is unavailable: ' + file.path);
      }
      const bytes = Buffer.from(await result.arrayBuffer());
      if (bytes.length !== file.size || createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
        throw new Error('Static asset integrity check failed: ' + file.path);
      }
      const target = path.join(process.cwd(), 'public', ...file.path.split('/'));
      await fs.mkdir(path.dirname(target), { recursive: true });
      const temporary = target + '.download-' + process.pid;
      try {
        await fs.writeFile(temporary, bytes);
        await fs.rename(temporary, target);
      } finally {
        await fs.rm(temporary, { force: true });
      }
    }
  }));
  console.log(`Static assets ready: ${manifest.files.length} files, ${total} bytes verified.`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
