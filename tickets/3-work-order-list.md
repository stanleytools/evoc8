# 3. Work orders missing from the list

**Area:** SQL Server
**File to fix:** `db/procedures/usp_ListWorkOrders.sql`

## Steps to reproduce

Run `npm run try 3`. It lists the work order table, then runs the stored procedure behind
the work order list.

## Expected

Every work order is listed, with the number of different parts used on it.
A work order that used no parts shows 0.

| WorkOrderId | PartLines |
| --- | --- |
| 1001 | 1 |
| 1002 | 2 |
| 1003 | 0 |
| 1004 | 2 |
| 1005 | 0 |

## Actual

Work orders 1003 and 1005 are missing. They were inspections and used no parts, and the
front desk cannot find them in the list.

## Constraint

Keep the column names as they are. The API reads the columns by name.
