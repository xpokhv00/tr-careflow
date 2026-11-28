using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Persistence;

/// <summary>
/// The EF Core context of the application database (SQL Server).
/// It maps the entities to the tables and columns prescribed by the assignment; the schema itself is
/// created by SQL scripts, not by EF Core migrations.
/// </summary>
/// <example>
/// <code>
/// services.AddHttpContextAccessor();
/// services.AddDbContext&lt;AppDbContext&gt;(options => options.UseSqlServer(connectionString));
/// services.AddScoped&lt;IAppDbContext&gt;(provider => provider.GetRequiredService&lt;AppDbContext&gt;());
/// </code>
/// </example>
public class AppDbContext : DbContext, IAppDbContext
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    /// <summary>Initializes a new instance of the <see cref="AppDbContext"/> class.</summary>
    /// <param name="options">The provider and connection settings of the context.</param>
    /// <param name="httpContextAccessor">
    /// Gives access to the current HTTP request, if there is one; the patient edit lock of the caller is read from it.
    /// </param>
    /// <exception cref="ArgumentNullException">Thrown when an argument is <c>null</c>.</exception>
    public AppDbContext(DbContextOptions<AppDbContext> options, IHttpContextAccessor httpContextAccessor)
        : base(options ?? throw new ArgumentNullException(nameof(options)))
    {
        ArgumentNullException.ThrowIfNull(httpContextAccessor);
        _httpContextAccessor = httpContextAccessor;
    }

    /// <inheritdoc />
    public DbSet<Pacient> Pacienti => Set<Pacient>();

    /// <inheritdoc />
    public DbSet<Serie> Serie => Set<Serie>();

    /// <inheritdoc />
    public DbSet<Kurz> Kurzy => Set<Kurz>();

    /// <inheritdoc />
    public DbSet<Uzivatel> Uzivatele => Set<Uzivatel>();

    /// <inheritdoc />
    public DbSet<Lokalita> Lokality => Set<Lokalita>();

    /// <inheritdoc />
    public DbSet<Technika> Techniky => Set<Technika>();

    /// <inheritdoc />
    public DbSet<Urychlovac> Urychlovace => Set<Urychlovac>();

    /// <inheritdoc />
    public DbSet<OutboxZaznam> OutboxZaznamy => Set<OutboxZaznam>();

    /// <inheritdoc />
    public DbSet<LuAktivita> LuAktivity => Set<LuAktivita>();

    /// <inheritdoc />
    public DbSet<ApiKlic> ApiKlice => Set<ApiKlic>();

    /// <inheritdoc />
    public DbSet<ImportZaznam> ImportZaznamy => Set<ImportZaznam>();

    /// <inheritdoc />
    public DbSet<ImportDavka> ImportDavky => Set<ImportDavka>();

    /// <inheritdoc />
    public DbSet<LegacyMigrationRun> LegacyMigrationRuns => Set<LegacyMigrationRun>();

    /// <summary>Gets the edit locks that users currently hold on patients.</summary>
    internal DbSet<PatientEditLease> PatientEditLeases => Set<PatientEditLease>();

    /// <summary>
    /// Saves the changes. When they touch a patient, a series or a course, the save first checks, inside
    /// one transaction with the save itself, that nobody else holds the edit lock of the affected patients.
    /// </summary>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The number of saved rows.</returns>
    /// <exception cref="PatientLockedException">
    /// Thrown when an affected patient is being edited by somebody else, or when the request carries an
    /// edit token whose lock is no longer valid.
    /// </exception>
    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        HashSet<int> patientIds = ChangeTracker.Entries<Pacient>()
            .Where(entry => entry.State is EntityState.Modified or EntityState.Deleted)
            .Select(entry => entry.Entity.PacientID)
            .ToHashSet();
        IEnumerable<EntityEntry<Serie>> changedSeries = ChangeTracker.Entries<Serie>()
            .Where(entry => entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted);
        foreach (EntityEntry<Serie> entry in changedSeries)
        {
            patientIds.Add(entry.Entity.PacientID);
            if (entry.State == EntityState.Modified)
            {
                patientIds.Add(entry.Property(series => series.PacientID).OriginalValue);
            }
        }

        // A course is locked through the patient of its series, which is looked up when the check runs.
        int[] seriesIds = ChangeTracker.Entries<Kurz>()
            .Where(entry => entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .SelectMany(entry => entry.State == EntityState.Modified
                ? new[] { entry.Entity.SerieID, entry.Property(course => course.SerieID).OriginalValue }
                : new[] { entry.Entity.SerieID })
            .Where(id => id > 0)
            .Distinct()
            .ToArray();

        // Rows that are not saved yet have no identifier and cannot be locked by anybody.
        patientIds.RemoveWhere(id => id <= 0);
        if (patientIds.Count == 0 && seriesIds.Length == 0)
        {
            return await base.SaveChangesAsync(cancellationToken);
        }

        if (Database.CurrentTransaction is not null)
        {
            await AssertPatientsWritableAsync(patientIds, seriesIds, cancellationToken);
            return await base.SaveChangesAsync(cancellationToken);
        }

        return await Database.CreateExecutionStrategy().ExecuteAsync(
            async token =>
            {
                await using IDbContextTransaction transaction = await Database.BeginTransactionAsync(token);
                await AssertPatientsWritableAsync(patientIds, seriesIds, token);
                int changes = await base.SaveChangesAsync(acceptAllChangesOnSuccess: false, token);
                await transaction.CommitAsync(token);
                ChangeTracker.AcceptAllChanges();
                return changes;
            },
            cancellationToken);
    }

    /// <inheritdoc />
    public void DiscardChanges() => ChangeTracker.Clear();

    /// <inheritdoc />
    protected override void OnModelCreating(ModelBuilder mb)
    {
        base.OnModelCreating(mb);

        mb.Entity<PatientEditLease>(e =>
        {
            e.ToTable("PatientEditLease");
            e.HasKey(x => x.PatientId);
            e.Property(x => x.PatientId).ValueGeneratedNever();
            e.Property(x => x.UserId).HasMaxLength(128);
            e.Property(x => x.Holder).HasMaxLength(256);
        });

        mb.Entity<Uzivatel>(e =>
        {
            e.ToTable("Uzivatel");
            e.HasKey(x => x.UzivatelID);
            e.Property(x => x.LastName).HasColumnName("Prijmeni").HasMaxLength(100).IsRequired();
            e.Property(x => x.FirstName).HasColumnName("Jmeno").HasMaxLength(100).IsRequired();
            e.Property(x => x.Role).HasConversion<string>().HasColumnType("VARCHAR(10)");
            e.Property(x => x.ExternalID).HasMaxLength(50);
            e.Property(x => x.Email).HasMaxLength(200);
            e.Ignore(x => x.FullName);
            e.HasIndex(x => new { x.Role, x.LegacyID }).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Uzivatel>(e);
        });

        mb.Entity<Pacient>(e =>
        {
            e.ToTable("Pacient");
            e.HasKey(x => x.PacientID);
            e.Property(x => x.RodneCislo).HasColumnType("CHAR(10)").IsRequired();
            e.Property(x => x.LastName).HasColumnName("Prijmeni").HasMaxLength(100).IsRequired();
            e.Property(x => x.FirstName).HasColumnName("Jmeno").HasMaxLength(100).IsRequired();
            e.HasIndex(x => x.RodneCislo).IsUnique();
            e.Ignore(x => x.FullName);
            e.HasIndex(x => x.LegacyID).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Pacient>(e);
        });

        mb.Entity<Lokalita>(e =>
        {
            e.ToTable("Lokalita");
            e.HasKey(x => x.LokalitaID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(100).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            e.Property(x => x.ExternalID).HasMaxLength(50);
            e.HasIndex(x => x.LegacyID).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Lokalita>(e);
        });

        mb.Entity<Technika>(e =>
        {
            e.ToTable("Technika");
            e.HasKey(x => x.TechnikaID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(100).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            e.Property(x => x.PlanningDays).HasColumnName("PocetDnuPlanovani");
            e.Property(x => x.RequiresVerification).HasColumnName("VyzadujeOvereni");
            e.Property(x => x.ExternalID).HasMaxLength(50);
            e.HasIndex(x => x.LegacyID).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Technika>(e);
        });

        mb.Entity<Urychlovac>(e =>
        {
            e.ToTable("Urychlovac");
            e.HasKey(x => x.UrychlovacID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(100).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            e.Property(x => x.ExternalID).HasMaxLength(50);
            e.HasIndex(x => x.LegacyID).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Urychlovac>(e);
        });

        mb.Entity<Serie>(e =>
        {
            e.ToTable("Serie");
            e.HasKey(x => x.SerieID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(255).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            e.Ignore(x => x.OVS);
            e.Ignore(x => x.EffectiveZakresleniDatum);

            e.HasOne(x => x.Pacient).WithMany(p => p.Serie).HasForeignKey(x => x.PacientID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.StazeniUzivatel).WithMany().HasForeignKey(x => x.StazeniUzivatelID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.KonturaceUzivatel).WithMany().HasForeignKey(x => x.KonturaceUzivatelID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.PlanovaniUzivatel).WithMany().HasForeignKey(x => x.PlanovaniUzivatelID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ZahajeniUzivatel).WithMany().HasForeignKey(x => x.ZahajeniUzivatelID).OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => x.PacientID);
            e.HasIndex(x => x.StazeniUzivatelID);
            e.HasIndex(x => x.KonturaceUzivatelID);
            e.HasIndex(x => x.PlanovaniUzivatelID);
            e.HasIndex(x => x.LegacyID).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Serie>(e);
        });

        mb.Entity<Kurz>(e =>
        {
            e.ToTable("Kurz");
            e.HasKey(x => x.KurzID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(255).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");

            e.HasOne(x => x.Serie).WithMany(s => s.Kurzy).HasForeignKey(x => x.SerieID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Lokalita).WithMany().HasForeignKey(x => x.LokalitaID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Technika).WithMany().HasForeignKey(x => x.TechnikaID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Urychlovac).WithMany().HasForeignKey(x => x.UrychlovacID).OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => x.SerieID);
            e.HasIndex(x => x.LegacyID).IsUnique().HasFilter("[LegacyID] IS NOT NULL");
            ConfigureAudit<Kurz>(e);
        });

        mb.Entity<OutboxZaznam>(e =>
        {
            e.ToTable("OutboxZaznam");
            e.HasKey(x => x.OutboxID);
            e.Property(x => x.Action).HasMaxLength(50).IsRequired();
            e.Property(x => x.Payload).IsRequired();
            e.HasOne(x => x.Serie).WithMany().HasForeignKey(x => x.SerieID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Uzivatel).WithMany().HasForeignKey(x => x.UzivatelID).OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<LuAktivita>(e =>
        {
            e.ToTable("LuAktivita");
            e.HasKey(x => x.LuAktivitaID);
            e.Property(x => x.AppointmentDateTime).HasPrecision(7);
            e.Property(x => x.ActivityName).HasColumnName("Nazev").HasMaxLength(255);
            e.Property(x => x.MachineId).HasMaxLength(50);
            e.Property(x => x.PatientFirstName).HasMaxLength(100);
            e.Property(x => x.AppointmentStatus).HasMaxLength(50);
            e.Property(x => x.VytvorenoDatumCas).HasColumnType("DATETIME2(0)");
            e.HasIndex(x => new { x.AppointmentDateTime, x.ActivityName, x.DimPatientID, x.MachineId })
                .HasDatabaseName("UX_LuAktivita_AriaAppointment")
                .IsUnique()
                .HasFilter("[IsAriaFeedAppointment] = 1");
        });

        mb.Entity<ApiKlic>(e =>
        {
            e.ToTable("ApiKlic");
            e.HasKey(x => x.ApiKlicID);
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.Property(x => x.KeyHash).HasMaxLength(64).IsRequired();
        });

        mb.Entity<ImportZaznam>(e =>
        {
            e.ToTable("ImportZaznam");
            e.HasKey(x => x.ImportZaznamID);
            e.Property(x => x.Zdroj).HasMaxLength(100).IsRequired();
            e.Property(x => x.DavkaID).HasMaxLength(200).IsRequired();
            e.Property(x => x.RodneCislo).HasMaxLength(20).IsRequired();
            e.Property(x => x.LastName).HasColumnName("Prijmeni").HasMaxLength(100).IsRequired();
            e.Property(x => x.FirstName).HasColumnName("Jmeno").HasMaxLength(100).IsRequired();
            e.Property(x => x.CourseId).HasMaxLength(255).IsRequired();
            e.Property(x => x.Stav).HasConversion<string>().HasMaxLength(20).IsRequired();
            e.Property(x => x.ZpracovalKym).HasMaxLength(100);
            e.Property(x => x.Payload).IsRequired();
            e.Property(x => x.PrijatoDatumCas).HasColumnType("DATETIME2(0)");
            e.Property(x => x.ZpracovanoDatumCas).HasColumnType("DATETIME2(0)");
            e.HasIndex(x => new { x.Stav, x.PrijatoDatumCas });
            e.HasIndex(x => new { x.RodneCislo, x.CourseId });
        });

        ConfigureLegacyMigrationRun(mb);

        mb.Entity<ImportDavka>(e =>
        {
            e.ToTable("ImportDavka");
            e.HasKey(x => x.ImportDavkaID);
            e.Property(x => x.Zdroj).HasMaxLength(100).IsRequired();
            e.Property(x => x.Typ).HasConversion<string>().HasMaxLength(10).IsRequired();
            e.Property(x => x.DavkaID).HasMaxLength(200).IsRequired();
            e.Property(x => x.HashSouboru).HasMaxLength(64);
            e.Property(x => x.Stav).HasConversion<string>().HasMaxLength(20).IsRequired();
            e.Property(x => x.SouborAkce).HasMaxLength(500);
            e.Property(x => x.PrijatoDatumCas).HasColumnType("DATETIME2(0)");
            e.HasIndex(x => x.PrijatoDatumCas);
            e.HasIndex(x => x.HashSouboru);
        });
    }

    private async Task AssertPatientsWritableAsync(HashSet<int> patientIds, int[] seriesIds, CancellationToken cancellationToken)
    {
        var affected = new HashSet<int>(patientIds);
        if (seriesIds.Length > 0)
        {
            affected.UnionWith(await Serie.AsNoTracking()
                .Where(series => seriesIds.Contains(series.SerieID))
                .Select(series => series.PacientID)
                .ToListAsync(cancellationToken));
        }

        // The locks are always taken in the same order, so that two saves cannot block each other.
        foreach (int patientId in affected.Order())
        {
            await PatientEditLocks.AssertWritableAsync(this, patientId, _httpContextAccessor.HttpContext, cancellationToken);
        }
    }

    private static void ConfigureLegacyMigrationRun(ModelBuilder mb) =>
        mb.Entity<LegacyMigrationRun>(e =>
        {
            e.ToTable("LegacyMigrationRun");
            e.HasKey(x => x.LegacyMigrationRunID);
            e.Property(x => x.Source).HasConversion<string>().HasMaxLength(20).IsRequired();
            e.Property(x => x.SourceFormat).HasConversion<string>().HasMaxLength(20).IsRequired();
            e.Property(x => x.SourceFiles).IsRequired();
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(30).IsRequired();
            e.Property(x => x.StartedBy).HasMaxLength(100).IsRequired();
            e.Property(x => x.StartedAt).HasColumnType("DATETIME2(0)");
            e.Property(x => x.FinishedAt).HasColumnType("DATETIME2(0)");
            e.Property(x => x.EntitySummary).IsRequired();
            e.Property(x => x.Issues).IsRequired();
            e.HasIndex(x => x.StartedAt);
        });

    private static void ConfigureAudit<T>(EntityTypeBuilder<T> entity)
        where T : AuditableEntity
    {
        entity.Property(x => x.VytvorenoKym).HasMaxLength(100).IsRequired();
        entity.Property(x => x.VytvorenoDatumCas).HasColumnType("DATETIME2(0)");
        entity.Property(x => x.ZmenenoKym).HasMaxLength(100);
        entity.Property(x => x.ZmenenoDatumCas).HasColumnType("DATETIME2(0)");
    }
}
