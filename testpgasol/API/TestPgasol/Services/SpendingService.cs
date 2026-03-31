using MySqlConnector;
using TestPgasol.Models;

namespace TestPgasol.Services;

public class SpendingService
{
    private readonly AppSettings _settings;

    public SpendingService(AppSettings settings)
    {
        _settings = settings;
    }

    public async Task<IResult> CreateAsync(CreateSpendingRequest request)
    {
        if (!DateOnly.TryParse(request.SpendingDate, out var dateOnly))
        {
            return Results.BadRequest("Tanggal tidak valid");
        }

        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string insert = @"INSERT INTO spendings (employee_id, department_id, value, spending_date)
                           VALUES (@EmployeeId, @DepartmentId, @Amount, @SpendingDate);
                           SELECT LAST_INSERT_ID();";

        await using var cmd = new MySqlCommand(insert, conn);
        cmd.Parameters.AddWithValue("@EmployeeId", request.EmployeeId);
        cmd.Parameters.AddWithValue("@DepartmentId", request.DepartmentId);
        cmd.Parameters.AddWithValue("@Amount", request.Amount);
        cmd.Parameters.AddWithValue("@SpendingDate", dateOnly);
        var id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
        return Results.Ok(new { id });
    }

    public async Task<IResult> UpdateAsync(int id, CreateSpendingRequest request)
    {
        if (!DateOnly.TryParse(request.SpendingDate, out var dateOnly))
        {
            return Results.BadRequest("Tanggal tidak valid");
        }

        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string update = @"UPDATE spendings SET employee_id=@EmployeeId, department_id=@DepartmentId, value=@Amount, spending_date=@SpendingDate
                           WHERE spending_id=@Id";
        await using var cmd = new MySqlCommand(update, conn);
        cmd.Parameters.AddWithValue("@EmployeeId", request.EmployeeId);
        cmd.Parameters.AddWithValue("@DepartmentId", request.DepartmentId);
        cmd.Parameters.AddWithValue("@Amount", request.Amount);
        cmd.Parameters.AddWithValue("@SpendingDate", dateOnly);
        cmd.Parameters.AddWithValue("@Id", id);
        var affected = await cmd.ExecuteNonQueryAsync();
        return affected > 0 ? Results.NoContent() : Results.NotFound();
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string delete = "DELETE FROM spendings WHERE spending_id=@Id";
        await using var cmd = new MySqlCommand(delete, conn);
        cmd.Parameters.AddWithValue("@Id", id);
        var affected = await cmd.ExecuteNonQueryAsync();
        return affected > 0 ? Results.NoContent() : Results.NotFound();
    }
}
