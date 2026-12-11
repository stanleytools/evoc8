-- Lists the parts the workshop needs to order more of.
-- Ticket 6: write the query. The requirement is in tickets/6-parts-to-reorder.md.
CREATE OR ALTER PROCEDURE dbo.usp_PartsToReorder
AS
BEGIN
  SET NOCOUNT ON;

  -- TODO: replace this query. It returns the right columns and no rows.
  SELECT PartNumber, Name, Stock, OnOrder, ReorderLevel
  FROM dbo.Part
  WHERE 1 = 0;
END
