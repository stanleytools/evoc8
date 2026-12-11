-- Lists work orders with the number of different parts used on each.
-- Pass a status to list only work orders in that status.
CREATE OR ALTER PROCEDURE dbo.usp_ListWorkOrders
  @Status VARCHAR(20) = NULL
AS
BEGIN
  SET NOCOUNT ON;

  SELECT wo.WorkOrderId,
         wo.Customer,
         wo.Equipment,
         wo.Status,
         COUNT(*) AS PartLines
  FROM dbo.WorkOrder wo
  JOIN dbo.WorkOrderPart wp ON wp.WorkOrderId = wo.WorkOrderId
  WHERE @Status IS NULL OR wo.Status = @Status
  GROUP BY wo.WorkOrderId, wo.Customer, wo.Equipment, wo.Status
  ORDER BY wo.WorkOrderId;
END
