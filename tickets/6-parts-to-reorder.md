# 6. Build: parts to reorder

**Area:** SQL Server
**File to write:** `db/procedures/usp_PartsToReorder.sql`

This one is not a bug. The stored procedure is an empty shell and you write its query.

## Requirement

The parts manager wants a list of the parts the workshop needs to order more of.

- A part needs reordering when its stock plus the quantity already on order is at or
  below its reorder level.
- Discontinued parts are never reordered.
- The part closest to running out comes first: lowest stock first. Parts with the same
  stock are in part number order.
- Return these columns: `PartNumber`, `Name`, `Stock`, `OnOrder`, `ReorderLevel`.

The table is `dbo.Part`. Its definition and starting data are in `db/schema.sql`.

## Try it

Run `npm run try 6`. It lists the part table, then runs your procedure.

The API endpoint `GET /api/parts/reorder` already calls this procedure. Nothing else
needs to change.
