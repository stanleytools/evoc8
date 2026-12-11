#!/usr/bin/env node
// Calls the API once and prints the answer.
//   npm run call -- GET /api/work-orders/1001
//   npm run call -- POST /api/work-orders/1004/approve manager
// The last word is who is calling: technician (the default), manager or nobody.
// Not part of any exercise.
const { connectSql } = require('./lib/db');
const { withEnvironment } = require('./lib/run');
const { release } = require('./lib/lock');

async function main() {
  const [method, route, who = 'technician'] = process.argv.slice(2);
  if (!method || !route || !route.startsWith('/') || !['technician', 'manager', 'nobody'].includes(who)) {
    console.log('Usage: npm run call -- <GET or POST> </api/...> [technician | manager | nobody]');
    process.exit(1);
  }

  const pool = await connectSql();
  await withEnvironment(pool, { say: (message) => console.log(message) }, async ({ api, apiError }) => {
    if (apiError) {
      console.log(`ERROR ${apiError}`);
      return;
    }
    const response = await api.call(method.toUpperCase(), route, { as: who === 'nobody' ? undefined : who });
    console.log(`\n${method.toUpperCase()} ${route}   (${who === 'nobody' ? 'not signed in' : `signed in as a ${who}`})`);
    console.log(`${response.status} ${response.statusText}`);
    if (response.body !== null) console.log(JSON.stringify(response.body, null, 2));
    else if (response.text) console.log(response.text.split('\n').slice(0, 12).join('\n'));
  });
  await pool.close();
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    release();
    process.exit(1);
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
