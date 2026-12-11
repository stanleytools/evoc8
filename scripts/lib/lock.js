// Stops two commands from resetting the database at the same moment,
// and makes sure only one results table is running. Not part of any exercise.
const fs = require('fs');
const os = require('os');
const path = require('path');

const LOCK_DIR = path.join(os.tmpdir(), 'workshop-checks.lock');
const LOCK_OWNER = path.join(LOCK_DIR, 'pid');
const WATCH_PID_FILE = path.join(os.tmpdir(), 'workshop-watch.pid');
const STALE_MS = 10 * 60 * 1000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let held = false;

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return false;
  }
}

function release() {
  if (!held) return;
  held = false;
  try {
    fs.rmSync(LOCK_DIR, { recursive: true, force: true });
  } catch (error) {
    // Already gone.
  }
}

/** True when the command that took the lock has gone away without releasing it. */
function abandoned() {
  try {
    const owner = Number(fs.readFileSync(LOCK_OWNER, 'utf8'));
    if (owner && !isRunning(owner)) return true;
  } catch (error) {
    // The owner has not written its id yet, or the lock was just released.
  }
  try {
    return Date.now() - fs.statSync(LOCK_DIR).mtimeMs > STALE_MS;
  } catch (error) {
    return false;
  }
}

async function acquire() {
  const deadline = Date.now() + STALE_MS;
  while (Date.now() < deadline) {
    try {
      fs.mkdirSync(LOCK_DIR);
      fs.writeFileSync(LOCK_OWNER, String(process.pid));
      held = true;
      return;
    } catch (error) {
      if (abandoned()) {
        try {
          fs.rmSync(LOCK_DIR, { recursive: true, force: true });
        } catch (removeError) {
          // Someone else removed it. Try again.
        }
      }
      await sleep(200);
    }
  }
  // Give up waiting rather than hang forever.
}

/** Runs one job at a time across every terminal. */
async function withLock(job) {
  await acquire();
  try {
    return await job();
  } finally {
    release();
  }
}

/** The newest results table wins: an older one in another terminal is stopped. */
async function becomeTheOnlyWatcher() {
  try {
    const previous = Number(fs.readFileSync(WATCH_PID_FILE, 'utf8'));
    if (previous && previous !== process.pid && isRunning(previous)) {
      process.kill(previous, 'SIGTERM');
      for (let i = 0; i < 100 && isRunning(previous); i += 1) await sleep(100);
    }
  } catch (error) {
    // No earlier results table.
  }
  fs.writeFileSync(WATCH_PID_FILE, String(process.pid));
}

function stopBeingTheWatcher() {
  try {
    if (Number(fs.readFileSync(WATCH_PID_FILE, 'utf8')) === process.pid) fs.unlinkSync(WATCH_PID_FILE);
  } catch (error) {
    // Nothing to clean up.
  }
}

process.on('exit', release);

module.exports = { withLock, becomeTheOnlyWatcher, stopBeingTheWatcher, release };
