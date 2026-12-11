# Cloud kit (pinned copy)

Not part of any exercise.

This folder is what lets code in this workspace use AWS without an AWS account:

- A local AWS emulator runs beside the workspace. The AWS SDK is pointed at it by the
  `AWS_ENDPOINT_URL` setting.
- `cloudkit.cjs` puts the emulator into a known state before every check. That state is
  described in `cloud/scenario.json`.
- `runners/dotnet-lambda/Program.cs` calls a Lambda function with an event, the way AWS would.

The version is in `VERSION`.
