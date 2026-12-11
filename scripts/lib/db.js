// Database helpers shared by the scripts. Not part of any exercise.
const fs = require('fs');
const path = require('path');
const sql = require('mssql');
const config = require('./config');

const ROOT = path.join(__dirname, '..', '..');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Keeps trying until the database answers, so the scripts work while it is still starting. */
async function retry(label, attempt, { tries = 60, waitMs = 3000, quiet = false } = {}) {
  let lastError;
  for (let i = 0; i < tries; i += 1) {
    try {
      return await attempt();
    } catch (error) {
      lastError = error;
      if (!quiet && i === 1) console.log(`Waiting for ${label} to start...`);
      await sleep(waitMs);
    }
  }
  throw new Error(`${label} did not respond: ${lastError && lastError.message}`);
}

async function connectSql(options) {
  await retry(
    'SQL Server',
    async () => {
      const master = new sql.ConnectionPool({ ...config.sql, database: 'master' });
      await master.connect();
      try {
        await master
          .request()
          .batch(`IF DB_ID('${config.sql.database}') IS NULL CREATE DATABASE [${config.sql.database}];`);
      } finally {
        await master.close();
      }
    },
    options,
  );

  return retry(
    'SQL Server',
    async () => {
      const pool = new sql.ConnectionPool(config.sql);
      await pool.connect();
      await pool.request().query('SELECT 1 AS ok');
      return pool;
    },
    options,
  );
}

/** Splits a script on GO lines, the way SQL Server tools do. */
function splitBatches(text) {
  return text
    .split(/^\s*GO\s*;?\s*$/gim)
    .map((batch) => batch.trim())
    .filter(Boolean);
}

/** Runs a .sql file and returns every result set it produced. */
async function runSqlText(pool, text) {
  const recordsets = [];
  for (const batch of splitBatches(text)) {
    const result = await pool.request().batch(batch);
    for (const recordset of result.recordsets || []) recordsets.push(recordset);
  }
  return recordsets;
}

async function runSqlFile(pool, relativePath) {
  return runSqlText(pool, fs.readFileSync(path.join(ROOT, relativePath), 'utf8'));
}

/** Puts the database back to its starting data. */
async function resetData(pool) {
  await runSqlFile(pool, 'db/schema.sql');
}

/** Loads every stored procedure in db/procedures. Returns load errors by file name. */
async function loadProcedures(pool) {
  const errors = {};
  const folder = path.join(ROOT, 'db', 'procedures');
  for (const file of fs.readdirSync(folder).filter((name) => name.endsWith('.sql')).sort()) {
    try {
      await runSqlText(pool, fs.readFileSync(path.join(folder, file), 'utf8'));
    } catch (error) {
      errors[`db/procedures/${file}`] = `could not load ${file}: ${describeSqlError(error)}`;
    }
  }
  return errors;
}

function describeSqlError(error) {
  const number = error && error.number ? `Msg ${error.number}: ` : '';
  return `${number}${(error && error.message) || error}`.replace(/\s+/g, ' ').trim();
}

module.exports = {
  ROOT,
  config,
  sleep,
  connectSql,
  splitBatches,
  runSqlText,
  runSqlFile,
  resetData,
  loadProcedures,
  describeSqlError,
};
