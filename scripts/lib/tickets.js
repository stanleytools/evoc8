// The list of tickets. Not part of any exercise.
module.exports = [
  {
    id: 1,
    area: 'C#',
    title: 'Rush fee is not charged',
    ticket: 'tickets/1-rush-fee.md',
    file: 'src/Workshop.Api/Pricing/RushPricing.cs',
  },
  {
    id: 2,
    area: 'REST API',
    title: 'Unknown work order gives a 500 error',
    ticket: 'tickets/2-unknown-work-order.md',
    file: 'src/Workshop.Api/Controllers/WorkOrdersController.cs',
  },
  {
    id: 3,
    area: 'SQL Server',
    title: 'Work orders missing from the list',
    ticket: 'tickets/3-work-order-list.md',
    file: 'db/procedures/usp_ListWorkOrders.sql',
  },
  {
    id: 4,
    area: 'Security',
    title: 'Technicians can approve work orders',
    ticket: 'tickets/4-approval.md',
    file: 'src/Workshop.Api/Controllers/WorkOrdersController.cs',
  },
  {
    id: 5,
    area: 'AWS',
    title: 'Missing attachment crashes function',
    ticket: 'tickets/5-missing-attachment.md',
    file: 'src/Workshop.Functions/AttachmentInfoFunction.cs',
  },
  {
    id: 6,
    area: 'SQL Server',
    title: 'Build: parts to reorder',
    ticket: 'tickets/6-parts-to-reorder.md',
    file: 'db/procedures/usp_PartsToReorder.sql',
  },
];
