#!/usr/bin/env node
// `npm run try 2` resets the data, compiles your current code and reproduces ticket 2.
// Not part of any exercise.
const { connectSql, describeSqlError, splitBatches } = require('./lib/db');
const { withEnvironment } = require('./lib/run');
const { release } = require('./lib/lock');
const tickets = require('./lib/tickets');
const fn = require('./lib/fn');

function printRows(rows) {
  if (!rows || rows.length === 0) {
    console.log('(no rows)\n');
    return;
  }
  console.table(rows);
}

async function runSql(pool, text) {
  for (const batch of splitBatches(text)) {
    console.log(batch.split('\n').map((line) => `  ${line}`).join('\n'));
    try {
      const result = await pool.request().batch(batch);
      for (const recordset of result.recordsets || []) printRows(recordset);
      if (!result.recordsets || result.recordsets.length === 0) console.log('(completed)\n');
    } catch (error) {
      console.log(`ERROR ${describeSqlError(error)}\n`);
    }
  }
}

async function request(environment, method, route, as) {
  const who = as ? `signed in as a ${as}` : 'not signed in';
  console.log(`  ${method} ${route}   (${who})`);
  if (environment.apiError) {
    console.log(`  ERROR ${environment.apiError}\n`);
    return;
  }
  const response = await environment.api.call(method, route, { as });
  console.log(`  ${response.status} ${response.statusText}`);
  if (response.body !== null) console.log(indent(JSON.stringify(response.body, null, 2)));
  else if (response.text) console.log(indent(response.text.split('\n').slice(0, 3).join('\n')));
  console.log('');
}

async function invoke(environment, workOrderId, fileName) {
  console.log(`  Lambda function AttachmentInfoFunction, called by API Gateway for`);
  console.log(`  GET /work-orders/${workOrderId}/attachments/${fileName}`);
  if (environment.functionError) {
    console.log(`  ERROR ${environment.functionError}\n`);
    return;
  }
  const result = await fn.invoke(fn.attachmentEvent(workOrderId, fileName));
  if (!result.ok) {
    console.log(`  The function threw ${result.errorType}: ${result.error}`);
    console.log('  API Gateway would answer 502 Bad Gateway.\n');
    return;
  }
  const response = fn.read(result.response);
  console.log(`  ${response.statusCode}`);
  console.log(indent(response.body ? JSON.stringify(response.body, null, 2) : String(response.raw)));
  console.log('');
}

const indent = (text) => text.split('\n').map((line) => `  ${line}`).join('\n');

const reproduce = {
  1: async (environment) => {
    console.log('Work order 1002 is a rush order. Work order 1001 is not.\n');
    await request(environment, 'GET', '/api/work-orders/1002/quote', 'technician');
    await request(environment, 'GET', '/api/work-orders/1001/quote', 'technician');
  },
  2: async (environment) => {
    console.log('There is no work order 9999.\n');
    await request(environment, 'GET', '/api/work-orders/9999', 'technician');
    await request(environment, 'GET', '/api/work-orders/1001', 'technician');
  },
  3: async (environment) => {
    const loadError = environment.loadErrors['db/procedures/usp_ListWorkOrders.sql'];
    if (loadError) console.log(`ERROR ${loadError}\n`);
    await runSql(
      environment.pool,
      `-- Every work order in the table.
SELECT WorkOrderId, Customer, Status FROM dbo.WorkOrder ORDER BY WorkOrderId;
GO
-- What the list procedure returns.
EXEC dbo.usp_ListWorkOrders;`,
    );
  },
  4: async (environment) => {
    console.log('Work order 1004 is awaiting approval. Only a manager may approve it.\n');
    await request(environment, 'POST', '/api/work-orders/1004/approve', 'technician');
    await runSql(environment.pool, 'SELECT WorkOrderId, Status, ApprovedBy FROM dbo.WorkOrder WHERE WorkOrderId = 1004;');
  },
  5: async (environment) => {
    console.log('Work order 1002 has one attached file, inspection-report.txt.\n');
    await invoke(environment, 1002, 'inspection-report.txt');
    await invoke(environment, 1002, 'missing-photo.jpg');
  },
  6: async (environment) => {
    const loadError = environment.loadErrors['db/procedures/usp_PartsToReorder.sql'];
    if (loadError) console.log(`ERROR ${loadError}\n`);
    await runSql(
      environment.pool,
      `-- Every part in the table.
SELECT PartNumber, Name, Stock, OnOrder, ReorderLevel, Discontinued FROM dbo.Part ORDER BY PartNumber;
GO
-- What your procedure returns.
EXEC dbo.usp_PartsToReorder;`,
    );
  },
};

async function main() {
  const id = Number(process.argv[2]);
  const ticket = tickets.find((entry) => entry.id === id);
  if (!ticket) {
    console.log('Usage: npm run try <ticket number 1 to 6>');
    process.exit(1);
  }

  const pool = await connectSql();
  await withEnvironment(pool, { say: (message) => console.log(message) }, async (environment) => {
    console.log(`\nTicket ${ticket.id}: ${ticket.title} (${ticket.area})\n`);
    await reproduce[ticket.id](environment);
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
