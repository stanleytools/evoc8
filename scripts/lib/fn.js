// Calls the Lambda function the way AWS would, using the cloud kit's runner.
// Not part of any exercise.
const config = require('./config');
const { ROOT, dotnetEnv, findDll } = require('./build');
const { run } = require('./proc');
const cloud = require('../../cloud-kit/cloudkit.cjs');

const HANDLER_TYPE = 'Workshop.Functions.AttachmentInfoFunction, Workshop.Functions';

/** The event API Gateway sends for GET /work-orders/{workOrderId}/attachments/{fileName}. */
function attachmentEvent(workOrderId, fileName) {
  return cloud.apiGatewayProxyEvent({
    method: 'GET',
    resource: '/work-orders/{workOrderId}/attachments/{fileName}',
    path: `/work-orders/${workOrderId}/attachments/${fileName}`,
    pathParameters: { workOrderId: String(workOrderId), fileName },
  });
}

/**
 * Returns { ok: true, response } when the function returned,
 * or { ok: false, errorType, error } when it threw.
 */
async function invoke(event) {
  const dll = findDll('functions');
  if (!dll) return { ok: false, errorType: 'NotBuilt', error: 'the function has not been built yet' };
  const result = await run('dotnet', [dll, HANDLER_TYPE, 'Handler'], {
    cwd: ROOT,
    input: JSON.stringify(event),
    timeoutMs: 90000,
    env: dotnetEnv({
      AWS_ENDPOINT_URL: config.aws.endpoint,
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || 'test',
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || 'test',
      AWS_REGION: process.env.AWS_REGION || 'us-east-1',
    }),
  });
  const lastLine = result.stdout.trim().split('\n').pop() || '';
  try {
    return JSON.parse(lastLine);
  } catch (error) {
    const message = `${result.stderr}\n${result.stdout}`.trim().split('\n').pop() || 'no output';
    return { ok: false, errorType: 'RunnerError', error: message.slice(0, 300) };
  }
}

/** The handler's response with its JSON body already read. */
function read(response) {
  const statusCode = response ? response.statusCode ?? response.StatusCode : undefined;
  const raw = response ? response.body ?? response.Body : undefined;
  let body = null;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch (error) {
    body = null;
  }
  return { statusCode, body, raw };
}

module.exports = { attachmentEvent, invoke, read };
