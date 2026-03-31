namespace TestPgasol.Models;

public class CombinedRow
{
    public int SpendingId { get; set; }
    public int EmployeeId { get; set; }
    public string EmployeeName { get; set; } = string.Empty;
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public DateOnly SpendingDate { get; set; }
    public decimal SpendingAmount { get; set; }
}
