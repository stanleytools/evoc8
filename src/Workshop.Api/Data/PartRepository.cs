using System.Data;
using Microsoft.Data.SqlClient;
using Workshop.Api.Models;

namespace Workshop.Api.Data;

public class PartRepository
{
    private readonly SqlConnectionFactory _connections;

    public PartRepository(SqlConnectionFactory connections)
    {
        _connections = connections;
    }

    /// <summary>Lists parts to reorder using the stored procedure dbo.usp_PartsToReorder.</summary>
    public async Task<List<PartStock>> ToReorderAsync()
    {
        await using var connection = await _connections.OpenAsync();
        await using var command = new SqlCommand("dbo.usp_PartsToReorder", connection)
        {
            CommandType = CommandType.StoredProcedure,
        };

        var parts = new List<PartStock>();
        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            parts.Add(new PartStock
            {
                PartNumber = reader.GetString(reader.GetOrdinal("PartNumber")),
                Name = reader.GetString(reader.GetOrdinal("Name")),
                Stock = reader.GetInt32(reader.GetOrdinal("Stock")),
                OnOrder = reader.GetInt32(reader.GetOrdinal("OnOrder")),
                ReorderLevel = reader.GetInt32(reader.GetOrdinal("ReorderLevel")),
            });
        }
        return parts;
    }
}
