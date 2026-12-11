# 5. Missing attachment crashes the function

**Area:** AWS (Lambda, API Gateway, S3)
**File to fix:** `src/Workshop.Functions/AttachmentInfoFunction.cs`

## Background

Photos and reports attached to a work order are stored in an Amazon S3 bucket. An AWS
Lambda function behind API Gateway returns the details of one attached file.

In this workspace the AWS SDK talks to a local emulator, so no AWS account is involved.
The function is the same code that would be deployed.

## Steps to reproduce

Run `npm run try 5`. It calls the function for a file that is in the bucket, then for one
that is not.

## Expected

| File | Answer |
| --- | --- |
| In the bucket | `200` with the file's details |
| Not in the bucket | `404` with a short message |

## Actual

For a file that is not in the bucket the function throws an exception, and API Gateway
answers `502 Bad Gateway`. Technicians see a server error when they open a work order
whose photo was never uploaded.

## Constraint

Only a missing file is a 404. Any other S3 failure, for example no permission to read the
bucket, must still surface as an error.
