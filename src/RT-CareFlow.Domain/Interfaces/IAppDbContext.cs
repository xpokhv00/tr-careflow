using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Domain.Interfaces;

/// <summary>
/// The application database as seen by the business logic: one set per entity and a unit of work.
/// </summary>
/// <example>
/// <code>
/// Pacient? patient = await db.Pacienti.FirstOrDefaultAsync(p => p.RodneCislo == "9001011234", cancellationToken);
/// db.Serie.Add(new Serie { Pacient = patient, Name = "C1" });
/// await db.SaveChangesAsync(cancellationToken);
/// </code>
/// </example>
public interface IAppDbContext
{
    /// <summary>Gets the patients.</summary>
    DbSet<Pacient> Pacienti { get; }

    /// <summary>Gets the treatment series of the patients.</summary>
    DbSet<Serie> Serie { get; }

    /// <summary>Gets the courses of the series.</summary>
    DbSet<Kurz> Kurzy { get; }

    /// <summary>Gets the workers of the department (doctors and physicists).</summary>
    DbSet<Uzivatel> Uzivatele { get; }

    /// <summary>Gets the codebook of anatomical locations.</summary>
    DbSet<Lokalita> Lokality { get; }

    /// <summary>Gets the codebook of irradiation techniques.</summary>
    DbSet<Technika> Techniky { get; }

    /// <summary>Gets the codebook of accelerators.</summary>
    DbSet<Urychlovac> Urychlovace { get; }

    /// <summary>Gets the notifications waiting for delivery.</summary>
    DbSet<OutboxZaznam> OutboxZaznamy { get; }

    /// <summary>Gets the activities on the treatment machines received from the external system.</summary>
    DbSet<LuAktivita> LuAktivity { get; }

    /// <summary>Gets the API keys of the external systems.</summary>
    DbSet<ApiKlic> ApiKlice { get; }

    /// <summary>Gets the patient records received from external systems (inbox and processing log).</summary>
    DbSet<ImportZaznam> ImportZaznamy { get; }

    /// <summary>Gets the history of the received import batches.</summary>
    DbSet<ImportDavka> ImportDavky { get; }

    /// <summary>Gets the history of the legacy data migration runs.</summary>
    DbSet<LegacyMigrationRun> LegacyMigrationRuns { get; }

    /// <summary>Saves every pending change in one database transaction.</summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The number of written rows.</returns>
    Task<int> SaveChangesAsync(CancellationToken ct = default);

    /// <summary>Forgets every change that has not been saved yet.</summary>
    void DiscardChanges();
}
