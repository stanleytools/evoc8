# 2. Unknown work order gives a 500 error

**Area:** REST API
**File to fix:** `src/Workshop.Api/Controllers/WorkOrdersController.cs`

## Steps to reproduce

Run `npm run try 2`. It asks for work order 9999, which does not exist, and then for work
order 1001, which does.

## Expected

`GET /api/work-orders/9999` answers `404 Not Found`.
Work order 1001 is still returned with `200 OK`.

## Actual

The API answers `500 Internal Server Error`. The technicians' mobile app shows
"Something went wrong" when it should say the work order was not found.
