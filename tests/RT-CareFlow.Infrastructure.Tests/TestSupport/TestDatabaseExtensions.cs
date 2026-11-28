using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Tests.TestSupport;

internal static class TestDatabaseExtensions
{
    /// <summary>
    /// Saves the new entities, and everything new they reference, the way an earlier request would have.
    /// The generated identifiers can be read from the passed entities afterwards, and an entity saved by
    /// an earlier call may be referenced again.
    /// </summary>
    public static async Task SeedAsync(this TestDatabase database, params object[] entities)
    {
        await using AppDbContext db = database.CreateContext();

        // Attaching inserts only the entities without an identifier; adding would insert the referenced saved ones again.
        db.AttachRange(entities);
        await db.SaveChangesAsync();
    }
}
