using MySqlConnector;
using TestPgasol.Infrastructure;
using TestPgasol.Models;

namespace TestPgasol.Services;

public class AuthService
{
    private readonly AppSettings _settings;
    private readonly ILogger<AuthService> _log;

    public AuthService(AppSettings settings, ILogger<AuthService> log)
    {
        _settings = settings;
        _log = log;
    }

    public async Task<IResult> LoginAsync(LoginRequest request)
    {
        try
        {
            var username = request.Username?.Trim();
            if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.Unauthorized();
            }

            await using var conn = new MySqlConnection(_settings.ConnectionString);
            await conn.OpenAsync();

            const string query = "SELECT id, username, password, level FROM user WHERE username = @Username LIMIT 1";
            await using var cmd = new MySqlCommand(query, conn);
            cmd.Parameters.AddWithValue("@Username", username);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync())
            {
                return Results.Unauthorized();
            }

            var passwordOrdinal = reader.GetOrdinal("password");
            var user = new UserAccount
            {
                Id = reader.GetInt32("id"),
                Username = reader.GetString("username"),
                PasswordHash = reader.IsDBNull(passwordOrdinal) ? string.Empty : reader.GetString(passwordOrdinal),
                Role = reader.GetString("level")
            };

            if (!PasswordHasher.Verify(request.Password, user.PasswordHash))
            {
                return Results.Unauthorized();
            }

            var normalizedRole = string.Equals(user.Role, "admin", StringComparison.OrdinalIgnoreCase)
                ? "Admin"
                : "User";

            var token = JwtHelper.GenerateToken(
                new UserAccount
                {
                    Id = user.Id,
                    Username = user.Username,
                    PasswordHash = user.PasswordHash,
                    Role = normalizedRole
                },
                _settings.JwtKey);

            return Results.Ok(new { token, role = normalizedRole });
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "Login error");
            return Results.Problem("Login gagal: " + ex.Message, statusCode: 500);
        }
    }
}
