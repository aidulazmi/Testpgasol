using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TestPgasol.Services;

namespace TestPgasol.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CombinedController : ControllerBase
{
    private readonly CombinedService _service;

    public CombinedController(CombinedService service)
    {
        _service = service;
    }

    [HttpGet]
    public Task<IResult> Get([FromQuery] string? search) => _service.GetCombinedAsync(search);
}
