using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Workshop.Api.Data;
using Workshop.Api.Pricing;

namespace Workshop.Api.Controllers;

[ApiController]
[Route("api/work-orders")]
[Authorize]
public class WorkOrdersController : ControllerBase
{
    private readonly WorkOrderRepository _workOrders;
    private readonly QuoteService _quotes;

    public WorkOrdersController(WorkOrderRepository workOrders, QuoteService quotes)
    {
        _workOrders = workOrders;
        _quotes = quotes;
    }

    // GET api/work-orders?status=Open
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string status)
    {
        return Ok(await _workOrders.ListAsync(status));
    }

    // GET api/work-orders/1001
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var order = await _workOrders.FindAsync(id);

        return Ok(new
        {
            id = order.Id,
            customer = order.Customer,
            equipment = order.Equipment,
            status = order.Status,
            rush = order.IsRush,
            laborHours = order.LaborHours,
            approvedBy = order.ApprovedBy,
        });
    }

    // GET api/work-orders/1001/quote
    [HttpGet("{id:int}/quote")]
    public async Task<IActionResult> GetQuote(int id)
    {
        var quote = await _quotes.QuoteAsync(id);
        if (quote == null)
        {
            return NotFound();
        }

        return Ok(quote);
    }

    // POST api/work-orders/1004/approve
    [HttpPost("{id:int}/approve")]
    [Authorize]
    public async Task<IActionResult> Approve(int id)
    {
        var approved = await _workOrders.ApproveAsync(id, User.Identity.Name);
        if (!approved)
        {
            return Conflict(new { message = $"Work order {id} is not awaiting approval." });
        }

        return Ok(new { id, status = "Approved", approvedBy = User.Identity.Name });
    }
}
