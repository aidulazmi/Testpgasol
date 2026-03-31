using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TestPgasol.Models;
using TestPgasol.Services;

namespace TestPgasol.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmployeesController : ControllerBase
{
    private readonly EmployeeService _service;

    public EmployeesController(EmployeeService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "Admin,User")]
    public Task<IResult> Get([FromQuery] string? search) => _service.GetAllAsync(search);

    [HttpPost]
    [Authorize(Roles = "Admin,User")]
    public Task<IResult> Create(CreateEmployeeRequest request) => _service.CreateAsync(request);

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IResult> Update(int id, CreateEmployeeRequest request) => _service.UpdateAsync(id, request);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IResult> Delete(int id) => _service.DeleteAsync(id);
}
