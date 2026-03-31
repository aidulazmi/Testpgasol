using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TestPgasol.Models;
using TestPgasol.Services;

namespace TestPgasol.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SpendingsController : ControllerBase
{
    private readonly SpendingService _service;

    public SpendingsController(SpendingService service)
    {
        _service = service;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,User")]
    public Task<IResult> Create(CreateSpendingRequest request) => _service.CreateAsync(request);

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IResult> Update(int id, CreateSpendingRequest request) => _service.UpdateAsync(id, request);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IResult> Delete(int id) => _service.DeleteAsync(id);
}
