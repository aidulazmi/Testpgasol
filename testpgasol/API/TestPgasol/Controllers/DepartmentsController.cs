using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TestPgasol.Models;
using TestPgasol.Services;

namespace TestPgasol.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DepartmentsController : ControllerBase
{
    private readonly DepartmentService _service;

    public DepartmentsController(DepartmentService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "Admin,User")]
    public Task<IResult> Get() => _service.GetAllAsync();

    [HttpPost]
    [Authorize(Roles = "Admin,User")]
    public Task<IResult> Create(CreateDepartmentRequest request) => _service.CreateAsync(request);

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IResult> Update(int id, CreateDepartmentRequest request) => _service.UpdateAsync(id, request);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public Task<IResult> Delete(int id) => _service.DeleteAsync(id);
}
