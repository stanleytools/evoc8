using Workshop.Api.Data;
using Workshop.Api.Models;

namespace Workshop.Api.Pricing;

public class QuoteService
{
    private readonly WorkOrderRepository _workOrders;

    public QuoteService(WorkOrderRepository workOrders)
    {
        _workOrders = workOrders;
    }

    /// <summary>Prices a work order. Returns null when there is no work order with that id.</summary>
    public async Task<Quote> QuoteAsync(int workOrderId)
    {
        var order = await _workOrders.FindAsync(workOrderId);
        if (order == null)
        {
            return null;
        }

        var partsTotal = await _workOrders.PartsTotalAsync(workOrderId);
        IPricingRule pricing = order.IsRush ? new RushPricing() : new StandardPricing();

        return new Quote
        {
            WorkOrderId = order.Id,
            Rush = order.IsRush,
            PartsTotal = partsTotal,
            LaborHours = order.LaborHours,
            Total = pricing.Calculate(partsTotal, order.LaborHours),
        };
    }
}
