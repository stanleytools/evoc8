// Starts the shop, unless it is already running in another terminal.
// In GitHub Codespaces it also makes the shop's address public, so the
// preview can load inside the editor without a sign-in cookie.
// Not part of any exercise.
import { spawn, spawnSync } from 'node:child_process';

const PORT = 5173;
const addresses = [`http://127.0.0.1:${PORT}/`, `http://[::1]:${PORT}/`];
const codespace = process.env.CODESPACES === 'true' ? process.env.CODESPACE_NAME : undefined;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function answers(address) {
  try {
    await fetch(address, { signal: AbortSignal.timeout(1500) });
    return true;
  } catch {
    return false;
  }
}

async function shopIsRunning() {
  const results = await Promise.all(addresses.map(answers));
  return results.some(Boolean);
}

/** Returns true when the address is public. Does nothing outside Codespaces. */
function makePreviewPublic() {
  if (!codespace) return false;
  const result = spawnSync(
    'gh',
    ['codespace', 'ports', 'visibility', `${PORT}:public`, '-c', codespace],
    { encoding: 'utf8', timeout: 20000 },
  );
  return result.status === 0;
}

async function makePreviewPublicWithRetries(tries) {
  for (let i = 0; i < tries; i += 1) {
    if (makePreviewPublic()) return true;
    await sleep(1500);
  }
  return false;
}

function reportPreview(isPublic) {
  if (!codespace) return;
  if (isPublic) {
    console.log('Preview address set to public so it can load inside the editor.');
    console.log('If the Storefront preview shows an error, click its reload arrow once.\n');
  } else {
    console.log('Could not make the preview address public.');
    console.log('To see the shop, open the Ports panel and click the globe icon next to "Storefront".\n');
  }
}

if (await shopIsRunning()) {
  console.log('\nThe shop is already running.');
  reportPreview(await makePreviewPublicWithRetries(2));
  console.log('To open it in its own tab, use the Ports panel and the globe icon next to "Storefront".\n');
  process.exit(0);
}

// Try before the shop starts, so the preview is public the moment it opens.
const publicBeforeStart = makePreviewPublic();

const server = spawn('npx', ['vite'], { stdio: 'inherit' });
server.on('exit', (code) => process.exit(code ?? 0));

if (codespace) {
  for (let i = 0; i < 40 && !(await shopIsRunning()); i += 1) await sleep(500);
  reportPreview(publicBeforeStart || (await makePreviewPublicWithRetries(5)));
}
