// Automated checks behind the results table. Not part of any exercise,
// and nothing here needs to change.
//
// Each check uses the API, a stored procedure or the Lambda function the way its ticket
// describes and reports whether the expected behavior happened. Any fix that produces the
// right behavior passes.
const path = require('path');
const config = require('./config');
const fn = require('./fn');
const { ROOT } = require('./build');
const cloud = require('../../cloud-kit/cloudkit.cjs');

const cents = (value) => Math.round(Number(String(value)) * 100);
const money = (value) => (cents(value) / 100).toFixed(2);
const pass = () => ({ passed: true, detail: '' });
const fail = (detail) => ({ passed: false, detail });

async function rows(pool, text) {
  const result = await pool.request().batch(text);
  return result.recordset || [];
}

// ---------------------------------------------------------------- 1
async function rushFee({ api, apiError }) {
  if (apiError) return fail(apiError);

  const rush = await api.call('GET', '/api/work-orders/1002/quote', { as: 'technician' });
  if (rush.status !== 200 || !rush.body) return fail(`the quote for work order 1002 answered ${rush.status}`);
  if (cents(rush.body.total) !== 30935) {
    return fail(`rush work order 1002 should total 309.35, got ${money(rush.body.total)}`);
  }

  const standard = await api.call('GET', '/api/work-orders/1001/quote', { as: 'technician' });
  if (standard.status !== 200 || !standard.body) {
    return fail(`the quote for work order 1001 answered ${standard.status}`);
  }
  if (cents(standard.body.total) !== 15475) {
    return fail(`work order 1001 is not a rush order and should total 154.75, got ${money(standard.body.total)}`);
  }
  return pass();
}

// ---------------------------------------------------------------- 2
async function unknownWorkOrder({ api, apiError }) {
  if (apiError) return fail(apiError);

  const missing = await api.call('GET', '/api/work-orders/9999', { as: 'technician' });
  if (missing.status !== 404) {
    return fail(`work order 9999 does not exist: expected 404 Not Found, got ${missing.status}`);
  }

  const existing = await api.call('GET', '/api/work-orders/1001', { as: 'technician' });
  if (existing.status !== 200 || !existing.body || existing.body.id !== 1001) {
    return fail(`work order 1001 exists and should still be returned; the API answered ${existing.status}`);
  }
  if (existing.body.customer !== 'Harlow Farms') {
    return fail('work order 1001 should still be returned with its customer and other details');
  }
  return pass();
}

// ---------------------------------------------------------------- 3
async function workOrderList({ pool, loadErrors }) {
  const loadError = loadErrors['db/procedures/usp_ListWorkOrders.sql'];
  if (loadError) return fail(loadError);

  const cases = [
    ['', { 1001: 1, 1002: 2, 1003: 0, 1004: 2, 1005: 0 }],
    [" @Status = 'Open'", { 1001: 1, 1002: 2, 1003: 0 }],
    [" @Status = 'Closed'", { 1005: 0 }],
  ];
  for (const [parameters, expected] of cases) {
    const label = parameters ? `the list for${parameters.replace('@Status =', ' status')}` : 'the list of all work orders';
    const found = await rows(pool, `EXEC dbo.usp_ListWorkOrders${parameters};`);
    const ids = found.map((row) => row.WorkOrderId);
    for (const id of Object.keys(expected).map(Number)) {
      if (!ids.includes(id)) return fail(`work order ${id} is missing from ${label}`);
    }
    if (ids.length !== Object.keys(expected).length) {
      return fail(`${label} should have ${Object.keys(expected).length} work orders, got ${ids.length}`);
    }
    for (const row of found) {
      if (Number(row.PartLines) !== expected[row.WorkOrderId]) {
        return fail(
          `work order ${row.WorkOrderId} has ${expected[row.WorkOrderId]} different parts, but ${label} shows ${row.PartLines}`,
        );
      }
    }
    if (ids.join(',') !== [...ids].sort((a, b) => a - b).join(',')) {
      return fail(`${label} should be in work order number order`);
    }
  }
  return pass();
}

// ---------------------------------------------------------------- 4
async function statusOf(pool, id) {
  const [row] = await rows(pool, `SELECT Status FROM dbo.WorkOrder WHERE WorkOrderId = ${id};`);
  return row ? row.Status : null;
}

async function approval({ pool, api, apiError }) {
  if (apiError) return fail(apiError);
  const route = '/api/work-orders/1004/approve';

  const notSignedIn = await api.call('POST', route);
  if (notSignedIn.status !== 401) {
    return fail(`a caller who is not signed in: expected 401 Unauthorized, got ${notSignedIn.status}`);
  }

  const technician = await api.call('POST', route, { as: 'technician' });
  if (technician.status !== 403 || (await statusOf(pool, 1004)) !== 'AwaitingApproval') {
    return fail(`a technician asked to approve work order 1004: expected 403 Forbidden, got ${technician.status}`);
  }

  const manager = await api.call('POST', route, { as: 'manager' });
  if (manager.status !== 200 || (await statusOf(pool, 1004)) !== 'Approved') {
    return fail(`a manager should be able to approve work order 1004: expected 200, got ${manager.status}`);
  }

  const reading = await api.call('GET', '/api/work-orders/1004', { as: 'technician' });
  if (reading.status !== 200) {
    return fail(`a technician should still be able to read work orders; got ${reading.status}`);
  }
  return pass();
}

// ---------------------------------------------------------------- 5
async function missingAttachment({ functionError }) {
  if (functionError) return fail(functionError);

  const scenario = cloud.loadScenario(path.join(ROOT, 'cloud', 'scenario.json'));
  const stored = scenario.aws.s3.buckets[0].objects[0];
  const [, workOrderId, fileName] = stored.key.split('/');

  const found = await fn.invoke(fn.attachmentEvent(workOrderId, fileName));
  if (!found.ok) return fail(`asking for a file that is in S3 failed: ${found.errorType}: ${found.error}`);
  const foundResponse = fn.read(found.response);
  if (foundResponse.statusCode !== 200 || !foundResponse.body) {
    return fail(`a file that is in S3 should answer 200; got ${foundResponse.statusCode}`);
  }
  if (Number(foundResponse.body.sizeBytes) !== Buffer.byteLength(stored.text)) {
    return fail(`${fileName} is ${Buffer.byteLength(stored.text)} bytes, but the function said ${foundResponse.body.sizeBytes}`);
  }

  const missing = await fn.invoke(fn.attachmentEvent(workOrderId, 'missing-photo.jpg'));
  if (!missing.ok) {
    return fail(`a file that is not in S3 made the function throw ${missing.errorType}: expected a 404 answer`);
  }
  const missingResponse = fn.read(missing.response);
  if (missingResponse.statusCode !== 404) {
    return fail(`a file that is not in S3: expected a 404 answer, got ${missingResponse.statusCode}`);
  }

  const badNumber = await fn.invoke(fn.attachmentEvent('abc', fileName));
  if (!badNumber.ok || fn.read(badNumber.response).statusCode !== 400) {
    return fail('a work order number that is not a number should still answer 400');
  }
  return pass();
}

// ---------------------------------------------------------------- 6
async function partsToReorder({ pool, loadErrors }) {
  const loadError = loadErrors['db/procedures/usp_PartsToReorder.sql'];
  if (loadError) return fail(loadError);

  const expected = [
    { PartNumber: 'P-300', Name: 'Oil seal', Stock: 0, OnOrder: 5, ReorderLevel: 5 },
    { PartNumber: 'P-100', Name: 'Hydraulic filter', Stock: 4, OnOrder: 0, ReorderLevel: 10 },
    { PartNumber: 'P-600', Name: 'Brake pad set', Stock: 4, OnOrder: 2, ReorderLevel: 12 },
  ];
  const found = await rows(pool, 'EXEC dbo.usp_PartsToReorder;');
  if (found.length === 0) return fail('the procedure returns no rows yet');

  for (const column of Object.keys(expected[0])) {
    if (!(column in found[0])) return fail(`the result should have a column named ${column}`);
  }
  const numbers = found.map((row) => row.PartNumber);
  for (const unwanted of [
    ['P-400', 'P-400 is discontinued and should not be listed'],
    ['P-200', 'P-200 has enough on order to cover its reorder level and should not be listed'],
    ['P-500', 'P-500 has plenty of stock and should not be listed'],
  ]) {
    if (numbers.includes(unwanted[0])) return fail(unwanted[1]);
  }
  for (const part of expected) {
    if (!numbers.includes(part.PartNumber)) {
      return fail(
        `${part.PartNumber} should be listed: stock ${part.Stock} plus ${part.OnOrder} on order is at or below its reorder level of ${part.ReorderLevel}`,
      );
    }
  }
  if (numbers.join(',') !== expected.map((part) => part.PartNumber).join(',')) {
    return fail(`the order should be ${expected.map((part) => part.PartNumber).join(', ')}; got ${numbers.join(', ')}`);
  }
  for (const part of expected) {
    const row = found.find((candidate) => candidate.PartNumber === part.PartNumber);
    for (const [column, value] of Object.entries(part)) {
      if (String(row[column]) !== String(value)) {
        return fail(`${part.PartNumber} should show ${column} ${value}, got ${row[column]}`);
      }
    }
  }
  return pass();
}

module.exports = {
  1: rushFee,
  2: unknownWorkOrder,
  3: workOrderList,
  4: approval,
  5: missingAttachment,
  6: partsToReorder,
  bucket: config.aws.bucket,
};
