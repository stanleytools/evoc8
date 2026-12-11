# 4. Technicians can approve work orders

**Area:** Security
**File to fix:** `src/Workshop.Api/Controllers/WorkOrdersController.cs`

## Background

Every caller sends a signed token. The token carries the user's name and one role:
`Technician` or `Manager`. `src/Workshop.Api/Program.cs` shows how the API reads it.

## Steps to reproduce

Run `npm run try 4`. A technician asks the API to approve work order 1004.

## Expected

Only a manager can approve a work order.

| Caller | Answer |
| --- | --- |
| Not signed in | `401 Unauthorized` |
| Technician | `403 Forbidden`, and the work order stays as it was |
| Manager | `200 OK`, and the work order becomes `Approved` |

Technicians can still read work orders.

## Actual

The technician gets `200 OK` and the work order is approved. Large jobs are meant to be
signed off by a manager before any work starts.
