#!/usr/bin/env node
// Code test cloud kit. Loads a scenario into the cloud emulators and builds
// sample events for function handlers. See README.md.
const fs = require('fs');

const awsEndpoint = () => (process.env.AWS_ENDPOINT_URL || 'http://moto:5000').replace(/\/+$/, '');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The emulator does not check signatures, but it treats a request with no Authorization
// header as an anonymous caller and refuses it. This header marks the kit as the same
// test account the code under test uses.
function awsHeaders() {
  const accessKey = process.env.AWS_ACCESS_KEY_ID || 'test';
  const region = process.env.AWS_REGION || 'us-east-1';
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return {
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${day}/${region}/s3/aws4_request, SignedHeaders=host, Signature=0`,
  };
}

async function call(method, url, body, headers) {
  const response = await fetch(url, { method, body, headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok && response.status !== 409) {
    throw new Error(`${method} ${url} answered ${response.status}`);
  }
  return response;
}

/** Waits until the AWS emulator answers, so scripts work while it is still starting. */
async function waitForAws({ tries = 40, waitMs = 1500, quiet = false } = {}) {
  let lastError;
  for (let i = 0; i < tries; i += 1) {
    try {
      await call('GET', `${awsEndpoint()}/moto-api/`);
      return;
    } catch (error) {
      lastError = error;
      if (!quiet && i === 1) console.log('Waiting for the AWS emulator to start...');
      await sleep(waitMs);
    }
  }
  throw new Error(`The AWS emulator did not respond: ${lastError && lastError.message}`);
}

/** Empties every emulator. */
async function reset() {
  await call('POST', `${awsEndpoint()}/moto-api/reset`);
}

/** Puts the emulators into the state a scenario describes. */
async function seed(scenario) {
  const buckets = (scenario.aws && scenario.aws.s3 && scenario.aws.s3.buckets) || [];
  for (const bucket of buckets) {
    await call('PUT', `${awsEndpoint()}/${bucket.name}`, undefined, awsHeaders());
    for (const object of bucket.objects || []) {
      const key = object.key.split('/').map(encodeURIComponent).join('/');
      await call('PUT', `${awsEndpoint()}/${bucket.name}/${key}`, object.text || '', awsHeaders());
    }
  }
}

function loadScenario(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** The event API Gateway hands a Lambda function for one HTTP request (proxy integration). */
function apiGatewayProxyEvent({ method = 'GET', resource = '/', path = '/', pathParameters = null, query = null, body = null } = {}) {
  return {
    resource,
    path,
    httpMethod: method,
    headers: { Accept: 'application/json' },
    multiValueHeaders: {},
    queryStringParameters: query,
    multiValueQueryStringParameters: null,
    pathParameters,
    stageVariables: null,
    requestContext: {
      resourcePath: resource,
      httpMethod: method,
      path,
      stage: 'test',
      requestId: 'cloud-kit-request',
      identity: { sourceIp: '127.0.0.1' },
    },
    body: body === null ? null : typeof body === 'string' ? body : JSON.stringify(body),
    isBase64Encoded: false,
  };
}

module.exports = { awsEndpoint, waitForAws, reset, seed, loadScenario, apiGatewayProxyEvent };

if (require.main === module) {
  const [command, file] = process.argv.slice(2);
  const run = async () => {
    if (command === 'reset') {
      await waitForAws();
      await reset();
    } else if (command === 'seed' && file) {
      await waitForAws();
      await seed(loadScenario(file));
    } else {
      console.log('Usage: cloudkit.cjs reset | seed <scenario.json>');
      process.exit(1);
    }
  };
  run().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
