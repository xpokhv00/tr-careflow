using System.Data;
using System.Data.Common;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Tests.Persistence;

/// <summary>
/// The in-memory database of the other tests runs any LINQ expression. SQL Server runs only what EF Core
/// can translate to SQL, so these tests build the real SQL of the queries with the SQL Server provider.
/// No server is needed: the connection is never opened and the commands are answered with empty results.
/// </summary>
[TestFixture]
public class SqlServerTranslationTests
{
    private CapturedSql _sql = null!;
    private AppDbContext _db = null!;

    [SetUp]
    public void SetUp()
    {
        _sql = new CapturedSql();
        DbContextOptions<AppDbContext> options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=unused;Database=unused")
            .AddInterceptors(_sql, new NeverOpenedConnection())
            .Options;
        _db = new AppDbContext(options, Mock.Of<IHttpContextAccessor>());
    }

    [TearDown]
    public void TearDown() => _db.Dispose();

    [Test]
    public async Task GetSerieList_ContoursDrawnPeriod_FiltersInSqlByTheDrawingDateOrTheDayOfTheContouring()
    {
        var query = new GetSerieListQuery(ZakresleniOd: new DateOnly(2026, 12, 1), ZakresleniDo: new DateOnly(2026, 12, 10));

        await new GetSerieListHandler(_db).Handle(query, CancellationToken.None);

        _sql.Commands.Should().HaveCount(2).And.AllSatisfy(command =>
            command.Should().Contain("COALESCE([s].[ZakresleniDatum], CASE").And.Contain("CAST([s].[KonturaceDatumCas] AS date)"));
    }

    [Test]
    public async Task GetSerieList_WaitingForPlanning_FiltersInSqlByTheDrawingDateOrTheContouringTime()
    {
        await new GetSerieListHandler(_db).Handle(new GetSerieListQuery(KPlanovani: true), CancellationToken.None);

        _sql.Commands.Should().HaveCount(2).And.AllSatisfy(command =>
            command.Should().Contain("([s].[ZakresleniDatum] IS NOT NULL OR [s].[KonturaceDatumCas] IS NOT NULL) AND [s].[PlanovaniUzivatelID] IS NULL"));
    }

    [Test]
    public async Task GetLuDashboard_AnyDay_ReadsTheFeedAppointmentsOfTheFiveDaysWithTheMachineNamesInOneQuery()
    {
        await new GetLuDashboardHandler(_db).Handle(new GetLuDashboardQuery(new DateOnly(2026, 11, 10)), CancellationToken.None);

        string command = _sql.Commands.Should().ContainSingle().Subject;
        command.Should().Contain("FROM [LuAktivita] AS [l]")
            .And.Contain("[l].[IsAriaFeedAppointment] = CAST(1 AS bit)")
            .And.Contain("FROM [Urychlovac] AS [u]")
            .And.Contain("[u].[ExternalID] = [l].[MachineId]")
            .And.Contain("ORDER BY [u].[UrychlovacID]");
    }

    /// <summary>Remembers the SQL of every query and answers it without a database.</summary>
    private sealed class CapturedSql : DbCommandInterceptor
    {
        public List<string> Commands { get; } = [];

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
        {
            Commands.Add(command.CommandText);
            return ValueTask.FromResult(InterceptionResult<DbDataReader>.SuppressWithResult(EmptyResultOf(command)));
        }

        /// <summary>A count needs its one row; any other query is answered with no rows.</summary>
        private static DataTableReader EmptyResultOf(DbCommand command)
        {
            var table = new DataTable();
            if (command.CommandText.StartsWith("SELECT COUNT", StringComparison.Ordinal))
            {
                table.Columns.Add("Count", typeof(int));
                table.Rows.Add(0);
            }

            return table.CreateDataReader();
        }
    }

    private sealed class NeverOpenedConnection : DbConnectionInterceptor
    {
        public override ValueTask<InterceptionResult> ConnectionOpeningAsync(
            DbConnection connection, ConnectionEventData eventData, InterceptionResult result, CancellationToken cancellationToken = default) =>
            ValueTask.FromResult(InterceptionResult.Suppress());

        public override ValueTask<InterceptionResult> ConnectionClosingAsync(
            DbConnection connection, ConnectionEventData eventData, InterceptionResult result) =>
            ValueTask.FromResult(InterceptionResult.Suppress());
    }
}
