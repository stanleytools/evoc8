using System.Data;
using Microsoft.Data.SqlClient;
using Workshop.Api.Models;

namespace Workshop.Api.Data;

public class WorkOrderRepository
{
    private readonly SqlConnectionFactory _connections;

    public WorkOrderRepository(SqlConnectionFactory connections)
    {
        _connections = connections;
    }

    /// <summary>Lists work orders using the stored procedure dbo.usp_ListWorkOrders.</summary>
    public async Task<List<WorkOrderSummary>> ListAsync(string status)
    {
        await using var connection = await _connections.OpenAsync();
        await using var command = new SqlCommand("dbo.usp_ListWorkOrders", connection)
        {
            CommandType = CommandType.StoredProcedure,
        };
        command.Parameters.AddWithValue("@Status", (object)status ?? DBNull.Value);

        var orders = new List<WorkOrderSummary>();
        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            orders.Add(new WorkOrderSummary
            {
                Id = reader.GetInt32(reader.GetOrdinal("WorkOrderId")),
                Customer = reader.GetString(reader.GetOrdinal("Customer")),
                Equipment = reader.GetString(reader.GetOrdinal("Equipment")),
                Status = reader.GetString(reader.GetOrdinal("Status")),
                PartLines = reader.GetInt32(reader.GetOrdinal("PartLines")),
            });
        }
        return orders;
    }

    /// <summary>Returns the work order, or null when there is no work order with that id.</summary>
    public async Task<WorkOrder> FindAsync(int id)
    {
        await using var connection = await _connections.OpenAsync();
        await using var command = new SqlCommand(
            @"SELECT WorkOrderId, Customer, Equipment, Status, IsRush, LaborHours, ApprovedBy
              FROM dbo.WorkOrder
              WHERE WorkOrderId = @Id", connection);
        command.Parameters.AddWithValue("@Id", id);

        await using var reader = await command.ExecuteReaderAsync();
        if (!await reader.ReadAsync())
        {
            return null;
        }

        return new WorkOrder
        {
            Id = reader.GetInt32(0),
            Customer = reader.GetString(1),
            Equipment = reader.GetString(2),
            Status = reader.GetString(3),
            IsRush = reader.GetBoolean(4),
            LaborHours = reader.GetDecimal(5),
            ApprovedBy = reader.IsDBNull(6) ? null : reader.GetString(6),
        };
    }

    /// <summary>Adds up quantity times unit price for every part on the work order.</summary>
    public async Task<decimal> PartsTotalAsync(int id)
    {
        await using var connection = await _connections.OpenAsync();
        await using var command = new SqlCommand(
            @"SELECT COALESCE(SUM(wp.Quantity * p.UnitPrice), 0)
              FROM dbo.WorkOrderPart wp
              JOIN dbo.Part p ON p.PartId = wp.PartId
              WHERE wp.WorkOrderId = @Id", connection);
        command.Parameters.AddWithValue("@Id", id);

        return Convert.ToDecimal(await command.ExecuteScalarAsync());
    }

    /// <summary>Approves a work order that is awaiting approval. Returns false if it was not.</summary>
    public async Task<bool> ApproveAsync(int id, string approvedBy)
    {
        await using var connection = await _connections.OpenAsync();
        await using var command = new SqlCommand(
            @"UPDATE dbo.WorkOrder
              SET Status = 'Approved', ApprovedBy = @ApprovedBy
              WHERE WorkOrderId = @Id AND Status = 'AwaitingApproval'", connection);
        command.Parameters.AddWithValue("@Id", id);
        command.Parameters.AddWithValue("@ApprovedBy", (object)approvedBy ?? DBNull.Value);

        return await command.ExecuteNonQueryAsync() == 1;
    }
}
