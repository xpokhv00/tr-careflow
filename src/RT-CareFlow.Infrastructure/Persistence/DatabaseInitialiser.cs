using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace RT_CareFlow.Infrastructure.Persistence;

/// <summary>
/// Prepares the database when the application starts. The work has two steps, because the legacy data
/// are taken over between them: the seed data build on the codebooks that the legacy migration brings.
/// </summary>
/// <example>
/// <code>
/// using IServiceScope scope = app.Services.CreateScope();
/// IDatabaseInitialiser initialiser = scope.ServiceProvider.GetRequiredService&lt;IDatabaseInitialiser&gt;();
/// await initialiser.InitialiseSchemaAsync();
/// await scope.ServiceProvider.GetRequiredService&lt;ILegacyStartupMigration&gt;().RunAsync();
/// await initialiser.SeedAsync();
/// </code>
/// </example>
public interface IDatabaseInitialiser
{
    /// <summary>
    /// Creates the database when it does not exist and applies the schema script.
    /// The script is idempotent, so the method is safe to call at every start.
    /// </summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the schema is ready.</returns>
    /// <exception cref="InvalidOperationException">Thrown when the connection string <c>DefaultConnection</c> is not configured.</exception>
    Task InitialiseSchemaAsync(CancellationToken ct = default);

    /// <summary>
    /// Applies the seed script. Call it after <see cref="InitialiseSchemaAsync"/> and after the legacy
    /// migration: the script gives the treatment machines taken over from the old system their external
    /// identifiers and would otherwise create those machines a second time.
    /// The script is idempotent, so the method is safe to call at every start.
    /// </summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the seed data are stored.</returns>
    /// <exception cref="InvalidOperationException">Thrown when the connection string <c>DefaultConnection</c> is not configured.</exception>
    Task SeedAsync(CancellationToken ct = default);
}

/// <summary>
/// Default implementation of <see cref="IDatabaseInitialiser"/> for SQL Server. It runs the scripts
/// <c>Scripts/schema.sql</c> and <c>Scripts/seed.sql</c> from the application folder.
/// </summary>
public class DatabaseInitialiser : IDatabaseInitialiser
{
    private const int ScriptCommandTimeoutSeconds = 120;

    private readonly IConfiguration _config;
    private readonly ILogger<DatabaseInitialiser> _logger;

    /// <summary>Initializes a new instance of the <see cref="DatabaseInitialiser"/> class.</summary>
    /// <param name="config">The application configuration with the connection string <c>DefaultConnection</c>.</param>
    /// <param name="logger">The logger.</param>
    public DatabaseInitialiser(IConfiguration config, ILogger<DatabaseInitialiser> logger)
    {
        ArgumentNullException.ThrowIfNull(config);
        ArgumentNullException.ThrowIfNull(logger);

        _config = config;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task InitialiseSchemaAsync(CancellationToken ct = default)
    {
        string connectionString = GetConnectionString();

        await EnsureDatabaseExistsAsync(connectionString, ct);
        await RunScriptAsync(connectionString, "schema.sql", ct);
    }

    /// <inheritdoc />
    public Task SeedAsync(CancellationToken ct = default) =>
        RunScriptAsync(GetConnectionString(), "seed.sql", ct);

    private string GetConnectionString() =>
        _config.GetConnectionString("DefaultConnection")
        ?? throw new InvalidOperationException("DefaultConnection not configured");

    private async Task EnsureDatabaseExistsAsync(string connectionString, CancellationToken ct)
    {
        var builder = new SqlConnectionStringBuilder(connectionString);
        string databaseName = builder.InitialCatalog;
        builder.InitialCatalog = "master";

        await using var connection = new SqlConnection(builder.ConnectionString);
        await connection.OpenAsync(ct);
        await using SqlCommand command = connection.CreateCommand();
        command.CommandText = $"IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'{databaseName}') CREATE DATABASE [{databaseName}]";
        await command.ExecuteNonQueryAsync(ct);
        _logger.LogInformation("Database {Db} ensured", databaseName);
    }

    private async Task RunScriptAsync(string connectionString, string scriptFileName, CancellationToken ct)
    {
        string scriptPath = Path.Combine(AppContext.BaseDirectory, "Scripts", scriptFileName);
        if (!File.Exists(scriptPath))
        {
            _logger.LogWarning("SQL script {Script} not found — skipping", scriptPath);
            return;
        }

        string sql = await File.ReadAllTextAsync(scriptPath, ct);

        await using var connection = new SqlConnection(connectionString);
        await connection.OpenAsync(ct);

        // GO is a batch separator of the SQL tools, not a T-SQL statement, so the script is split on it here.
        string[] batches = sql.Split(["\nGO\n", "\nGO\r\n", "\r\nGO\r\n"], StringSplitOptions.RemoveEmptyEntries);
        foreach (string batch in batches)
        {
            string trimmed = batch.Trim();
            if (string.IsNullOrWhiteSpace(trimmed))
            {
                continue;
            }

            await using SqlCommand command = connection.CreateCommand();
            command.CommandText = trimmed;
            command.CommandTimeout = ScriptCommandTimeoutSeconds;
            try
            {
                await command.ExecuteNonQueryAsync(ct);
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
