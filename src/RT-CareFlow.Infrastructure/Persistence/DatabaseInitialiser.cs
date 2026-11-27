using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace RT_CareFlow.Infrastructure.Persistence;

public interface IDatabaseInitialiser
{
    Task InitialiseAsync(CancellationToken ct = default);
}

public class DatabaseInitialiser : IDatabaseInitialiser
{
    private readonly IConfiguration _config;
    private readonly ILogger<DatabaseInitialiser> _logger;

    public DatabaseInitialiser(IConfiguration config, ILogger<DatabaseInitialiser> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task InitialiseAsync(CancellationToken ct = default)
    {
        var connectionString = _config.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection not configured");

        await EnsureDatabaseExistsAsync(connectionString, ct);
        await RunScriptAsync(connectionString, "schema.sql", ct);
        await RunScriptAsync(connectionString, "seed.sql", ct);
    }

    private async Task EnsureDatabaseExistsAsync(string connectionString, CancellationToken ct)
    {
        var builder = new SqlConnectionStringBuilder(connectionString);
        var dbName = builder.InitialCatalog;
        builder.InitialCatalog = "master";

        await using var conn = new SqlConnection(builder.ConnectionString);
        await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = $"IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'{dbName}') CREATE DATABASE [{dbName}]";
        await cmd.ExecuteNonQueryAsync(ct);
        _logger.LogInformation("Database {Db} ensured", dbName);
    }

    private async Task RunScriptAsync(string connectionString, string scriptFileName, CancellationToken ct)
    {
        var scriptPath = Path.Combine(AppContext.BaseDirectory, "Scripts", scriptFileName);
        if (!File.Exists(scriptPath))
        {
            _logger.LogWarning("SQL script {Script} not found — skipping", scriptPath);
            return;
        }

        var sql = await File.ReadAllTextAsync(scriptPath, ct);

        await using var conn = new SqlConnection(connectionString);
        await conn.OpenAsync(ct);

        // Split on GO batch separators
        var batches = sql.Split(["\nGO\n", "\nGO\r\n", "\r\nGO\r\n"], StringSplitOptions.RemoveEmptyEntries);
        foreach (var batch in batches)
        {
            var trimmed = batch.Trim();
            if (string.IsNullOrWhiteSpace(trimmed)) continue;
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = trimmed;
            cmd.CommandTimeout = 120;
            try
            {
                await cmd.ExecuteNonQueryAsync(ct);
            }
            catch (SqlException ex) when (ex.Number is 2714 or 1913 or 2705 or 1801)
            {
                // 2714 = object already exists, 1913 = index exists, 2705 = column already exists, 1801 = db already exists
                _logger.LogDebug("Skipping already-applied SQL statement in {Script}: {Msg}", scriptFileName, ex.Message);
            }
        }

        _logger.LogInformation("SQL script {Script} applied", scriptFileName);
    }
}
