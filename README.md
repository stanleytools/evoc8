# Workshop: live exercises

A small system for an equipment repair workshop. It tracks work orders, the parts used
on them, and the files attached to them.

Everything is already running in this workspace:

- **A REST API** written in C# with ASP.NET Core.
- **SQL Server**, which holds the work orders, the parts and two stored procedures.
- **An AWS Lambda function** that reads from Amazon S3. A local emulator stands in for
  AWS, so no AWS account is involved.

There are six tickets. Five describe a bug, and each of those fixes is one to six lines.
The last ticket asks you to write a short query.

## How this works

1. A terminal opens on its own and shows a results table for all six tickets. The first
   time, wait for the database to start and the code to compile. It re-checks every
   ticket each time you save a file. If no table appears, open a terminal and run
   `npm run watch`.
2. Open the tickets in order: `tickets/1-rush-fee.md` first.
3. Open a second terminal (the **+** button in the terminal panel) and run the command in
   the ticket to see the problem, for example `npm run try 1`.
4. Change the file named in the ticket and save it. Watch the results table. A re-check
   takes a few seconds because the C# code is compiled first.
5. A ticket is done when it shows **PASS**.

## Commands

| Command | What it does |
| --- | --- |
| `npm run try 1` | Resets the data, compiles your current code, and reproduces ticket 1 (use 1 to 6) |
| `npm run check` | Runs all six checks once |
| `npm run call -- GET /api/work-orders/1001` | Calls the API as a technician and prints the answer |
| `npm run call -- POST /api/work-orders/1004/approve manager` | Calls the API as a manager. Use `nobody` for a caller who is not signed in |
| `npm run sql -- "SELECT * FROM dbo.Part"` | Runs any T-SQL and prints the result |

Every command starts from the same clean data, so you cannot break anything.

## Ground rules

- Talk through what you are thinking. How you get to the fix matters as much as the fix.
- Only the file named in each ticket needs to change.
- Official documentation is fine to use. Ask your interviewer before using anything else.
- Leave `scripts/`, `tools/`, `cloud/` and `cloud-kit/` as they are.

## Where things are

```
tickets/                  the six tickets
src/Workshop.Api/         the REST API: controllers, pricing rules, data access
src/Workshop.Functions/   the AWS Lambda function
db/schema.sql             table definitions and starting data, worth reading
db/procedures/            the stored procedures
scripts/                  the commands above
```
