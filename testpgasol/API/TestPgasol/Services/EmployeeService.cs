using MySqlConnector;
using TestPgasol.Models;

namespace TestPgasol.Services;

public class EmployeeService
{
    private readonly AppSettings _settings;

    public EmployeeService(AppSettings settings)
    {
        _settings = settings;
    }

    public async Task<IResult> GetAllAsync(string? search)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();

        const string sql = @"SELECT e.employee_id AS Id,
                                      e.employee_name AS Name,
                                      e.department_id AS DepartmentId,
                                      d.department_name AS DepartmentName
                               FROM employees e
                               LEFT JOIN departments d ON e.department_id = d.department_id
                               WHERE (@term IS NULL OR e.employee_name LIKE @term OR d.department_name LIKE @term)
                               ORDER BY e.employee_name ASC";

        await using var cmd = new MySqlCommand(sql, conn);
        cmd.Parameters.AddWithValue("@term", string.IsNullOrWhiteSpace(search) ? null : $"%{search}%");

        var list = new List<object>();
        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            list.Add(new
            {
                id = reader.GetInt32("Id"),
                name = reader.GetString("Name"),
                departmentId = reader.IsDBNull(reader.GetOrdinal("DepartmentId")) ? (int?)null : reader.GetInt32("DepartmentId"),
                departmentName = reader.IsDBNull(reader.GetOrdinal("DepartmentName")) ? string.Empty : reader.GetString("DepartmentName")
            });
        }

        return Results.Ok(list);
    }

    public async Task<IResult> CreateAsync(CreateEmployeeRequest request)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string insert = "INSERT INTO employees (employee_name, department_id) VALUES (@Name, @DepartmentId); SELECT LAST_INSERT_ID();";
        await using var cmd = new MySqlCommand(insert, conn);
        cmd.Parameters.AddWithValue("@Name", request.Name);
        cmd.Parameters.AddWithValue("@DepartmentId", request.DepartmentId);
        var id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
        return Results.Ok(new { id, name = request.Name, departmentId = request.DepartmentId });
    }

    public async Task<IResult> UpdateAsync(int id, CreateEmployeeRequest request)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string update = "UPDATE employees SET employee_name=@Name, department_id=@DepartmentId WHERE employee_id=@Id";
        await using var cmd = new MySqlCommand(update, conn);
        cmd.Parameters.AddWithValue("@Name", request.Name);
        cmd.Parameters.AddWithValue("@DepartmentId", request.DepartmentId);
        cmd.Parameters.AddWithValue("@Id", id);
        var affected = await cmd.ExecuteNonQueryAsync();
        return affected > 0 ? Results.NoContent() : Results.NotFound();
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string delete = "DELETE FROM employees WHERE employee_id=@Id";
        await using var cmd = new MySqlCommand(delete, conn);
        cmd.Parameters.AddWithValue("@Id", id);
        var affected = await cmd.ExecuteNonQueryAsync();
        return affected > 0 ? Results.NoContent() : Results.NotFound();
    }
}
