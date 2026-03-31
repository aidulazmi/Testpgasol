using MySqlConnector;
using TestPgasol.Models;

namespace TestPgasol.Services;

public class CombinedService
{
    private readonly AppSettings _settings;

    public CombinedService(AppSettings settings)
    {
        _settings = settings;
    }

    public async Task<IResult> GetCombinedAsync(string? search)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();

        var query = @"SELECT s.spending_id AS SpendingId,
                         e.employee_id AS EmployeeId,
                         e.employee_name AS EmployeeName,
                         d.department_id AS DepartmentId,
                         d.department_name AS DepartmentName,
                         s.spending_date AS SpendingDate,
                         s.value AS Amount
                  FROM spendings s
                  INNER JOIN employees e ON s.employee_id = e.employee_id
                  INNER JOIN departments d ON s.department_id = d.department_id
                  WHERE (@term IS NULL OR e.employee_name LIKE @term OR d.department_name LIKE @term)
                  ORDER BY s.value ASC";

        await using var cmd = new MySqlCommand(query, conn);
        cmd.Parameters.AddWithValue("@term", string.IsNullOrWhiteSpace(search) ? null : $"%{search}%");

        var list = new List<CombinedRow>();
        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            list.Add(new CombinedRow
            {
                SpendingId = reader.GetInt32("SpendingId"),
                EmployeeId = reader.GetInt32("EmployeeId"),
                EmployeeName = reader.GetString("EmployeeName"),
                DepartmentId = reader.GetInt32("DepartmentId"),
                DepartmentName = reader.GetString("DepartmentName"),
                SpendingDate = DateOnly.FromDateTime(reader.GetDateTime("SpendingDate")),
                SpendingAmount = reader.GetDecimal("Amount")
            });
        }

        return Results.Ok(list);
    }
}
