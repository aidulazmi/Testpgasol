using MySqlConnector;
using TestPgasol.Models;

namespace TestPgasol.Infrastructure;

public class DatabaseInitializer
{
    private readonly AppSettings _settings;

    public DatabaseInitializer(AppSettings settings)
    {
        _settings = settings;
    }

    public async Task EnsureDatabaseAsync()
    {
        var builder = new MySqlConnectionStringBuilder(_settings.ConnectionString);
        var databaseName = builder.Database;

        var serverBuilder = new MySqlConnectionStringBuilder(_settings.ConnectionString) { Database = string.Empty };
        await using (var serverConn = new MySqlConnection(serverBuilder.ConnectionString))
        {
            await serverConn.OpenAsync();
            await using var createDbCmd = new MySqlCommand($"CREATE DATABASE IF NOT EXISTS `{databaseName}`;", serverConn);
            await createDbCmd.ExecuteNonQueryAsync();
        }

        await using var conn = new MySqlConnection(_settings.ConnectionString);
        await conn.OpenAsync();

        var ddl = @"
            CREATE TABLE IF NOT EXISTS departments (
                department_id INT AUTO_INCREMENT PRIMARY KEY,
                department_name VARCHAR(100) NOT NULL UNIQUE
            );

            CREATE TABLE IF NOT EXISTS employees (
                employee_id INT AUTO_INCREMENT PRIMARY KEY,
                employee_name VARCHAR(150) NOT NULL,
                department_id INT,
                CONSTRAINT FK_Department FOREIGN KEY (department_id) REFERENCES departments(department_id)
            );

            CREATE TABLE IF NOT EXISTS spendings (
                spending_id INT AUTO_INCREMENT PRIMARY KEY,
                employee_id INT,
                department_id INT,
                value DECIMAL(18,2),
                spending_date DATE,
                CONSTRAINT FK_Employee FOREIGN KEY (employee_id) REFERENCES employees(employee_id),
                CONSTRAINT FK_Department_Spending FOREIGN KEY (department_id) REFERENCES departments(department_id)
            );

            CREATE TABLE IF NOT EXISTS user (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) NOT NULL UNIQUE,
                password VARCHAR(256) NOT NULL,
                level ENUM('admin','user') NOT NULL
            );";

        await using (var cmd = new MySqlCommand(ddl, conn))
        {
            await cmd.ExecuteNonQueryAsync();
        }

        const string adminCheck = "SELECT COUNT(*) FROM user WHERE username='admin'";
        const string userCheck = "SELECT COUNT(*) FROM user WHERE username='user'";

        await SeedUser(conn, adminCheck, "admin", "admin123", "admin");
        await SeedUser(conn, userCheck, "user", "user123", "user");
    }

    private static async Task SeedUser(MySqlConnection conn, string checkSql, string username, string password, string role)
    {
        await using var check = new MySqlCommand(checkSql, conn);
        var exists = Convert.ToInt32(await check.ExecuteScalarAsync()) > 0;
        if (exists) return;

        const string insert = "INSERT INTO user (username, password, level) VALUES (@Username, @Password, @Role)";
        await using var cmd = new MySqlCommand(insert, conn);
        cmd.Parameters.AddWithValue("@Username", username);
        cmd.Parameters.AddWithValue("@Password", PasswordHasher.Hash(password));
        cmd.Parameters.AddWithValue("@Role", role);
        await cmd.ExecuteNonQueryAsync();
    }
}
