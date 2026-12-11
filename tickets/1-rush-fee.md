# 1. Rush fee is not charged

**Area:** C#
**File to fix:** `src/Workshop.Api/Pricing/RushPricing.cs`

## Steps to reproduce

Run `npm run try 1` in a terminal. It asks the API to price a rush work order and a
standard one.

## Expected

A rush order costs the standard price plus a 15% rush fee.

| Work order | Rush | Parts | Labor | Total |
| --- | --- | --- | --- | --- |
| 1002 | Yes | 79.00 | 2 hours at 95.00 | 309.35 |
| 1001 | No | 12.25 | 1.5 hours at 95.00 | 154.75 |

## Actual

Work order 1002 is priced at 269.00, the standard price. The workshop has not been
charging the rush fee on any rush order.
