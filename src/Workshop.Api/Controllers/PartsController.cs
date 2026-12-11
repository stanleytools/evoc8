using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Workshop.Api.Data;

namespace Workshop.Api.Controllers;

[ApiController]
[Route("api/parts")]
[Authorize]
public class PartsController : ControllerBase
{
    private readonly PartRepository _parts;

    public PartsController(PartRepository parts)
    {
        _parts = parts;
    }

    // GET api/parts/reorder
    [HttpGet("reorder")]
    public async Task<IActionResult> ToReorder()
    {
        return Ok(await _parts.ToReorderAsync());
    }
}
