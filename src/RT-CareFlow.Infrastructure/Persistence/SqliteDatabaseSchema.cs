using Microsoft.EntityFrameworkCore;

namespace RT_CareFlow.Infrastructure.Persistence;

public static class SqliteDatabaseSchema
{
    public static async Task EnsureAsync(AppDbContext db, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var hasFractions = await db.Database.SqlQueryRaw<int>(
            "SELECT COUNT(*) AS Value FROM pragma_table_info('Kurz') WHERE name = 'PocetFrakci'").SingleAsync(ct);
        if (hasFractions == 0)
        {
            await db.Database.ExecuteSqlRawAsync("""
                ALTER TABLE Kurz ADD COLUMN PocetFrakci INTEGER NULL
                    CHECK (PocetFrakci BETWEEN 1 AND 60)
                """, ct);
        }
        await transaction.CommitAsync(ct);
    }
}
