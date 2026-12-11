// Gets everything ready for a run: compiles the code, resets the database and the AWS
// emulator, and starts the API. Not part of any exercise.
const fs = require('fs');
const path = require('path');
const { ROOT, resetData, loadProcedures } = require('./db');
const { build } = require('./build');
const { startApi } = require('./api');
const { withLock } = require('./lock');
const tickets = require('./tickets');
const checks = require('./checks');
const cloud = require('../../cloud-kit/cloudkit.cjs');

let lastBuild = null;

/**
 * Runs `job` with a freshly reset environment and stops the API afterwards.
 * Pass { compile: false } to reuse the last build when no C# file has changed.
 */
function withEnvironment(pool, { compile = true, say = () => {} } = {}, job) {
  return withLock(async () => {
    if (compile || !lastBuild) {
      say('Compiling...');
      lastBuild = { api: await build('api'), functions: await build('functions') };
    }

    await resetData(pool);
    const loadErrors = await loadProcedures(pool);

    let cloudError = null;
    try {
      await cloud.waitForAws({ tries: 10, quiet: true });
      await cloud.reset();
      await cloud.seed(cloud.loadScenario(path.join(ROOT, 'cloud', 'scenario.json')));
    } catch (error) {
      cloudError = `the AWS emulator is not ready: ${error.message}`;
    }

    let api = null;
    let apiError = lastBuild.api.ok ? null : `the code does not build: ${lastBuild.api.error}`;
    if (!apiError) {
      try {
        api = await startApi();
      } catch (error) {
        apiError = error.message;
      }
    }
    const functionError = lastBuild.functions.ok
      ? cloudError
      : `the code does not build: ${lastBuild.functions.error}`;

    try {
      return await job({ pool, api, apiError, functionError, loadErrors });
    } finally {
      if (api) await api.stop();
    }
  });
}

async function runAllChecks(pool, options) {
  return withEnvironment(pool, options, async (environment) => {
    const results = [];
    for (const ticket of tickets) {
      let outcome;
      try {
        outcome = await checks[ticket.id](environment);
      } catch (error) {
        outcome = { passed: false, detail: String((error && error.message) || error).replace(/\s+/g, ' ') };
      }
      results.push({ id: ticket.id, area: ticket.area, title: ticket.title, ...outcome });
    }
    return results;
  });
}

module.exports = { withEnvironment, runAllChecks, readFile: (file) => fs.readFileSync(path.join(ROOT, file), 'utf8') };
