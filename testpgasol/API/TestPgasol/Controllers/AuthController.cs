using Microsoft.AspNetCore.Mvc;
using TestPgasol.Models;
using TestPgasol.Services;

namespace TestPgasol.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthService _auth;

    public AuthController(AuthService auth)
    {
        _auth = auth;
    }

    [HttpPost("login")]
    public Task<IResult> Login(LoginRequest request) => _auth.LoginAsync(request);
}
