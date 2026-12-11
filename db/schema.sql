-- Rebuilds the tables and starting data. Runs before every check.
-- Not part of any exercise, but worth reading.
DROP TABLE IF EXISTS dbo.WorkOrderPart;
DROP TABLE IF EXISTS dbo.WorkOrder;
DROP TABLE IF EXISTS dbo.Part;
GO

-- A part the workshop keeps on the shelf.
CREATE TABLE dbo.Part (
  PartId       INT NOT NULL PRIMARY KEY,
  PartNumber   VARCHAR(20) NOT NULL UNIQUE,
  Name         NVARCHAR(100) NOT NULL,
  UnitPrice    DECIMAL(10,2) NOT NULL,
  Stock        INT NOT NULL,            -- how many are on the shelf now
  OnOrder      INT NOT NULL,            -- how many are ordered from suppliers and not yet delivered
  ReorderLevel INT NOT NULL,            -- the level at which the workshop orders more
  Discontinued BIT NOT NULL DEFAULT 0   -- 1 = no longer sold, never reordered
);

-- A job on one piece of a customer's equipment.
CREATE TABLE dbo.WorkOrder (
  WorkOrderId INT NOT NULL PRIMARY KEY,
  Customer    NVARCHAR(100) NOT NULL,
  Equipment   NVARCHAR(100) NOT NULL,
  Status      VARCHAR(20) NOT NULL CHECK (Status IN ('Open', 'AwaitingApproval', 'Approved', 'Closed')),
  IsRush      BIT NOT NULL DEFAULT 0,
  LaborHours  DECIMAL(6,2) NOT NULL,
  ApprovedBy  NVARCHAR(100) NULL
);

-- The parts used on a work order. A work order can have no parts, for example an inspection.
CREATE TABLE dbo.WorkOrderPart (
  WorkOrderId INT NOT NULL REFERENCES dbo.WorkOrder (WorkOrderId),
  PartId      INT NOT NULL REFERENCES dbo.Part (PartId),
  Quantity    INT NOT NULL CHECK (Quantity > 0),
  PRIMARY KEY (WorkOrderId, PartId)
);
GO

INSERT INTO dbo.Part (PartId, PartNumber, Name, UnitPrice, Stock, OnOrder, ReorderLevel, Discontinued) VALUES
  (1, 'P-500', N'Air filter',       12.25, 30,  0,  8, 0),
  (2, 'P-600', N'Brake pad set',    58.00,  4,  2, 12, 0),
  (3, 'P-200', N'Drive belt',       42.00,  2, 20, 10, 0),
  (4, 'P-100', N'Hydraulic filter', 18.50,  4,  0, 10, 0),
  (5, 'P-400', N'Spark plug',        4.10,  1,  0,  6, 1),
  (6, 'P-300', N'Oil seal',          6.75,  0,  5,  5, 0);

INSERT INTO dbo.WorkOrder (WorkOrderId, Customer, Equipment, Status, IsRush, LaborHours) VALUES
  (1001, N'Harlow Farms',          N'Compact tractor',   'Open',             0, 1.50),
  (1002, N'Brightside Rentals',    N'Skid steer loader', 'Open',             1, 2.00),
  (1003, N'Northfield Parks Dept', N'Ride-on mower',     'Open',             0, 0.50),
  (1004, N'Delmar Construction',   N'Mini excavator',    'AwaitingApproval', 0, 6.00),
  (1005, N'Harlow Farms',          N'Hay baler',         'Closed',           0, 3.00);

INSERT INTO dbo.WorkOrderPart (WorkOrderId, PartId, Quantity) VALUES
  (1001, 1, 1),   -- 1 x P-500 air filter
  (1002, 4, 2),   -- 2 x P-100 hydraulic filter
  (1002, 3, 1),   -- 1 x P-200 drive belt
  (1004, 2, 1),   -- 1 x P-600 brake pad set
  (1004, 6, 4);   -- 4 x P-300 oil seal
-- Work orders 1003 and 1005 were inspections and used no parts.
GO
