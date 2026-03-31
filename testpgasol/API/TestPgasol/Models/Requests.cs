namespace TestPgasol.Models;

public record LoginRequest(string Username, string Password);
public record CreateDepartmentRequest(string Name);
public record CreateEmployeeRequest(string Name, int DepartmentId);
public record CreateSpendingRequest(int EmployeeId, int DepartmentId, decimal Amount, string SpendingDate);
