// Starts the API, signs test users in, and calls it. Not part of any exercise.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const config = require('./config');
const { ROOT, dotnetEnv, findDll } = require('./build');

const PID_FILE = path.join(os.tmpdir(), 'workshop-api.pid');
const BASE = `http://127.0.0.1:${config.api.port}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let running = null;

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return false;
  }
}

/** Stops an API left running by a command that was interrupted. */
async function stopLeftover() {
  let pid;
  try {
    pid = Number(fs.readFileSync(PID_FILE, 'utf8'));
  } catch (error) {
    return;
  }
  try {
    const commandLine = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8');
    if (commandLine.includes('Workshop.Api')) {
      process.kill(pid, 'SIGKILL');
      for (let i = 0; i < 40 && isRunning(pid); i += 1) await sleep(100);
    }
  } catch (error) {
    // Not running any more.
  }
  try {
    fs.unlinkSync(PID_FILE);
  } catch (error) {
    // Already gone.
  }
}

/** A signed token for a test user, the same kind the API expects from a real sign-in. */
function tokenFor(who) {
  const user = config.api.users[who];
  if (!user) throw new Error(`Unknown user "${who}". Use technician or manager.`);
  const now = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    ...user,
    iss: config.api.issuer,
    aud: config.api.audience,
    iat: now,
    nbf: now - 60,
    exp: now + 3600,
  })}`;
  const signature = crypto.createHmac('sha256', config.api.signingKey).update(body).digest('base64url');
  return `${body}.${signature}`;
}

/** Calls the API. `as` is technician, manager, or left out for a caller who is not signed in. */
async function call(method, route, { as } = {}) {
  const headers = { Accept: 'application/json' };
  if (as) headers.Authorization = `Bearer ${tokenFor(as)}`;
  const response = await fetch(`${BASE}${route}`, { method, headers, signal: AbortSignal.timeout(20000) });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch (error) {
    body = null;
  }
  return { status: response.status, statusText: response.statusText, body, text };
}

async function startApi() {
  await stopLeftover();
  const dll = findDll('api');
  if (!dll) throw new Error('the API has not been built yet');

  const child = spawn('dotnet', [dll], {
    cwd: path.join(ROOT, 'src', 'Workshop.Api'),
    env: dotnetEnv({
      ASPNETCORE_ENVIRONMENT: 'Development',
      ASPNETCORE_URLS: BASE,
      ConnectionStrings__Workshop: config.api.connectionString,
      Jwt__SigningKey: config.api.signingKey,
      Jwt__Issuer: config.api.issuer,
      Jwt__Audience: config.api.audience,
    }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  let exited = false;
  const keep = (chunk) => {
    log = `${log}${chunk}`.slice(-6000);
  };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  child.on('error', () => {
    exited = true;
  });
  child.on('exit', () => {
    exited = true;
  });
  try {
    fs.writeFileSync(PID_FILE, String(child.pid));
  } catch (error) {
    // Only used to clean up after an interrupted command.
  }

  const stop = async () => {
    if (!exited) {
      child.kill('SIGTERM');
      for (let i = 0; i < 50 && !exited; i += 1) await sleep(100);
      if (!exited) child.kill('SIGKILL');
    }
    if (running === child) running = null;
    try {
      fs.unlinkSync(PID_FILE);
    } catch (error) {
      // Already gone.
    }
  };
  running = child;

  for (let i = 0; i < 160; i += 1) {
    if (exited) {
      const lastLine = log.trim().split('\n').filter(Boolean).pop() || 'no message';
      throw new Error(`the API stopped while starting: ${lastLine.trim().slice(0, 200)}`);
    }
    try {
      const response = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return { stop, call, log: () => log };
    } catch (error) {
      // Not listening yet.
    }
    await sleep(250);
  }
  await stop();
  throw new Error('the API did not start within 40 seconds');
}

// If this command is interrupted, do not leave the API running.
process.on('exit', () => {
  if (running) {
    try {
      running.kill('SIGKILL');
    } catch (error) {
      // Already stopped.
    }
  }
});

module.exports = { BASE, startApi, call, tokenFor };
