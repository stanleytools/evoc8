namespace Workshop.Api.Models;

public class WorkOrder
{
    public int Id { get; set; }
    public string Customer { get; set; }
    public string Equipment { get; set; }
    public string Status { get; set; }
    public bool IsRush { get; set; }
    public decimal LaborHours { get; set; }
    public string ApprovedBy { get; set; }
}

/// <summary>One row of the work order list.</summary>
public class WorkOrderSummary
{
    public int Id { get; set; }
    public string Customer { get; set; }
    public string Equipment { get; set; }
    public string Status { get; set; }
    public int PartLines { get; set; }
}

public class Quote
{
    public int WorkOrderId { get; set; }
    public bool Rush { get; set; }
    public decimal PartsTotal { get; set; }
    public decimal LaborHours { get; set; }
    public decimal Total { get; set; }
}
