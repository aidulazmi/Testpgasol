using MySqlConnector;
using TestPgasol.Models;

namespace TestPgasol.Services;

public class DepartmentService
{
    private readonly AppSettings _settings;

    public DepartmentService(AppSettings settings)
    {
        _settings = settings;
    }

    public async Task<IResult> GetAllAsync()
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string sql = "SELECT department_id AS Id, department_name AS Name FROM departments ORDER BY department_name";
        await using var cmd = new MySqlCommand(sql, conn);
        var list = new List<object>();
        await using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            list.Add(new { id = reader.GetInt32("Id"), name = reader.GetString("Name") });
        }
        return Results.Ok(list);
    }

    public async Task<IResult> CreateAsync(CreateDepartmentRequest request)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string insert = "INSERT INTO departments (department_name) VALUES (@Name); SELECT LAST_INSERT_ID();";
        await using var cmd = new MySqlCommand(insert, conn);
        cmd.Parameters.AddWithValue("@Name", request.Name);
        var id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
        return Results.Ok(new { id, name = request.Name });
    }

    public async Task<IResult> UpdateAsync(int id, CreateDepartmentRequest request)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string update = "UPDATE departments SET department_name=@Name WHERE department_id=@Id";
        await using var cmd = new MySqlCommand(update, conn);
        cmd.Parameters.AddWithValue("@Name", request.Name);
        cmd.Parameters.AddWithValue("@Id", id);
        var affected = await cmd.ExecuteNonQueryAsync();
        return affected > 0 ? Results.NoContent() : Results.NotFound();
    }

    public async Task<IResult> DeleteAsync(int id)
    {
        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();
        const string delete = "DELETE FROM departments WHERE department_id=@Id";
        await using var cmd = new MySqlCommand(delete, conn);
        cmd.Parameters.AddWithValue("@Id", id);
        var affected = await cmd.ExecuteNonQueryAsync();
        return affected > 0 ? Results.NoContent() : Results.NotFound();
    }
}
