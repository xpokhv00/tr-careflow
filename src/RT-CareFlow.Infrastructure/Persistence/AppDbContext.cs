using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Fhir;

namespace RT_CareFlow.Infrastructure.Persistence;

public class AppDbContext : DbContext, IAppDbContext
{
    private readonly IHttpContextAccessor _http;
    private readonly ClinicalSync? _clinicalSync;

    public AppDbContext(DbContextOptions<AppDbContext> options, IHttpContextAccessor http, ClinicalSync? clinicalSync = null) : base(options)
    {
        _http = http;
        _clinicalSync = clinicalSync;
    }

    internal DbSet<PatientEditLease> PatientEditLeases => Set<PatientEditLease>();
    internal DbSet<FhirRecordVersion> FhirRecordVersions => Set<FhirRecordVersion>();
    internal DbSet<FhirJournalEntry> FhirWriteJournal => Set<FhirJournalEntry>();
    internal Task<int> SaveProjectionAsync(CancellationToken ct) => base.SaveChangesAsync(ct);
    internal Task FlushClinicalAsync(CancellationToken ct) => _clinicalSync?.FlushAsync(ct) ?? Task.CompletedTask;

    public DbSet<Pacient> Pacienti => Set<Pacient>();
    public DbSet<Serie> Serie => Set<Serie>();
    public DbSet<Kurz> Kurzy => Set<Kurz>();
    public DbSet<Uzivatel> Uzivatele => Set<Uzivatel>();
    public DbSet<Lokalita> Lokality => Set<Lokalita>();
    public DbSet<Technika> Techniky => Set<Technika>();
    public DbSet<Urychlovac> Urychlovace => Set<Urychlovac>();
    public DbSet<OutboxZaznam> OutboxZaznamy => Set<OutboxZaznam>();
    public DbSet<LuAktivita> LuAktivity => Set<LuAktivita>();
    public DbSet<ApiKlic> ApiKlice => Set<ApiKlic>();
    public DbSet<ImportZaznam> ImportZaznamy => Set<ImportZaznam>();
    public DbSet<ImportDavka> ImportDavky => Set<ImportDavka>();

    public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        var mutations = _clinicalSync?.Capture(this);
        var patientIds = ChangeTracker.Entries<Pacient>()
            .Where(e => e.State is EntityState.Modified or EntityState.Deleted)
            .Select(e => e.Entity.PacientID).ToHashSet();
        var changedSeries = ChangeTracker.Entries<Serie>()
            .Where(e => e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted);
        foreach (var entry in changedSeries)
        {
            patientIds.Add(entry.Entity.PacientID);
            if (entry.State == EntityState.Modified)
                patientIds.Add(entry.Property(x => x.PacientID).OriginalValue);
        }

        var seriesIds = ChangeTracker.Entries<Kurz>()
            .Where(e => e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .SelectMany(e => e.State == EntityState.Modified
                ? new[] { e.Entity.SerieID, e.Property(x => x.SerieID).OriginalValue }
                : new[] { e.Entity.SerieID })
            .Where(id => id > 0).Distinct().ToArray();
        patientIds.RemoveWhere(id => id <= 0);
        if (patientIds.Count == 0 && seriesIds.Length == 0 && mutations is not { Count: > 0 })
            return await base.SaveChangesAsync(ct);

        async Task CheckPatientLocks(CancellationToken cancellation)
        {
            var affected = new HashSet<int>(patientIds);
            if (seriesIds.Length > 0)
                affected.UnionWith(await Serie.AsNoTracking().Where(s => seriesIds.Contains(s.SerieID))
                    .Select(s => s.PacientID).ToListAsync(cancellation));
            foreach (var id in affected.Order())
                await PatientEditLocks.AssertWritableAsync(this, id, _http.HttpContext, cancellation);
        }

        if (Database.CurrentTransaction is not null)
        {
            await CheckPatientLocks(ct);
            return await SaveAndStageAsync(ct);
        }

        if (mutations is { Count: > 0 })
        {
            int changes;
            await using (var transaction = await Database.BeginTransactionAsync(ct))
            {
                await CheckPatientLocks(ct);
                changes = await SaveAndStageAsync(ct);
                await transaction.CommitAsync(ct);
            }
            await FlushClinicalAsync(ct);
            return changes;
        }

        return await Database.CreateExecutionStrategy().ExecuteAsync(async cancellation =>
        {
            await using var transaction = await Database.BeginTransactionAsync(cancellation);
            await CheckPatientLocks(cancellation);
            var changes = await base.SaveChangesAsync(false, cancellation);
            await transaction.CommitAsync(cancellation);
            ChangeTracker.AcceptAllChanges();
            return changes;
        }, ct);

        async Task<int> SaveAndStageAsync(CancellationToken cancellation)
        {
            if (mutations is not { Count: > 0 })
                return await base.SaveChangesAsync(cancellation);
            var imports = ChangeTracker.Entries<ImportZaznam>()
                .Where(entry => entry.State == EntityState.Modified && entry.Entity.Stav == ImportStav.Zpracovano && entry.Entity.SerieID == null)
                .Select(entry => entry.Entity).ToList();
            var notifications = ChangeTracker.Entries<OutboxZaznam>().Where(entry => entry.State == EntityState.Added).ToList();
            var deferred = notifications.Select(entry => entry.Entity).ToList();
            foreach (var notification in notifications)
                notification.State = EntityState.Detached;
            var changes = await base.SaveChangesAsync(cancellation);
            await _clinicalSync!.StageAsync(this, mutations, imports, deferred, cancellation);
            return changes;
        }
    }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        base.OnModelCreating(mb);

        mb.Entity<FhirRecordVersion>().ToTable("FhirRecordVersion").HasKey(row => row.Endpoint);
        mb.Entity<FhirJournalEntry>().ToTable("FhirWriteJournal");
        var isSqlite = Database.IsSqlite();

        mb.Entity<PatientEditLease>(entity =>
        {
            entity.ToTable("PatientEditLease");
            entity.HasKey(x => x.PatientId);
            entity.Property(x => x.PatientId).ValueGeneratedNever();
            entity.Property(x => x.UserId).HasMaxLength(128);
            entity.Property(x => x.Holder).HasMaxLength(256);
            if (isSqlite)
                entity.HasOne<Pacient>().WithOne().HasForeignKey<PatientEditLease>(x => x.PatientId)
                    .OnDelete(DeleteBehavior.Cascade);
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
            ConfigureAudit<Pacient>(e);
        });

        mb.Entity<Lokalita>(e =>
        {
            e.ToTable("Lokalita");
            e.HasKey(x => x.LokalitaID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(100).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            e.Property(x => x.ExternalID).HasMaxLength(50);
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
            ConfigureAudit<Technika>(e);
        });

        mb.Entity<Urychlovac>(e =>
        {
            e.ToTable("Urychlovac");
            e.HasKey(x => x.UrychlovacID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(100).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            e.Property(x => x.ExternalID).HasMaxLength(50);
            if (isSqlite)
                e.Property(x => x.ExternalID).UseCollation("NOCASE");
            ConfigureAudit<Urychlovac>(e);
        });

        mb.Entity<Serie>(e =>
        {
            e.ToTable("Serie");
            e.HasKey(x => x.SerieID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(255).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");
            if (isSqlite)
                e.Property(x => x.Name).UseCollation("NOCASE");
            e.Ignore(x => x.OVS);

            e.HasOne(x => x.Pacient).WithMany(p => p.Serie).HasForeignKey(x => x.PacientID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.StazeniUzivatel).WithMany().HasForeignKey(x => x.StazeniUzivatelID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.KonturaceUzivatel).WithMany().HasForeignKey(x => x.KonturaceUzivatelID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.PlanovaniUzivatel).WithMany().HasForeignKey(x => x.PlanovaniUzivatelID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ZahajeniUzivatel).WithMany().HasForeignKey(x => x.ZahajeniUzivatelID).OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => x.PacientID);
            e.HasIndex(x => x.StazeniUzivatelID);
            e.HasIndex(x => x.KonturaceUzivatelID);
            e.HasIndex(x => x.PlanovaniUzivatelID);
            ConfigureAudit<Serie>(e);
        });

        mb.Entity<Kurz>(e =>
        {
            e.ToTable("Kurz", table => table.HasCheckConstraint("CK_Kurz_PocetFrakci", "PocetFrakci BETWEEN 1 AND 60"));
            e.HasKey(x => x.KurzID);
            e.Property(x => x.Name).HasColumnName("Nazev").HasMaxLength(255).IsRequired();
            e.Property(x => x.Note).HasColumnName("Poznamka");

            e.HasOne(x => x.Serie).WithMany(s => s.Kurzy).HasForeignKey(x => x.SerieID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Lokalita).WithMany().HasForeignKey(x => x.LokalitaID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Technika).WithMany().HasForeignKey(x => x.TechnikaID).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Urychlovac).WithMany().HasForeignKey(x => x.UrychlovacID).OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => x.SerieID);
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
            if (isSqlite)
            {
                e.Property(x => x.ActivityName).IsRequired(false);
                e.Property(x => x.MachineId).IsRequired(false).UseCollation("NOCASE");
                e.Property(x => x.VytvorenoDatumCas).HasDefaultValueSql("CURRENT_TIMESTAMP");
            }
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
            if (isSqlite)
            {
                e.Property(x => x.KeyHash).UseCollation("NOCASE");
                e.HasIndex(x => x.KeyHash).IsUnique();
            }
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
            e.Property(x => x.Stav).HasMaxLength(20).IsRequired();
            e.Property(x => x.ZpracovalKym).HasMaxLength(100);
            e.Property(x => x.Payload).IsRequired();
            e.Property(x => x.PrijatoDatumCas).HasColumnType("DATETIME2(0)");
            e.Property(x => x.ZpracovanoDatumCas).HasColumnType("DATETIME2(0)");
            if (isSqlite)
            {
                e.Property(x => x.CourseId).UseCollation("NOCASE");
                e.HasOne<ImportDavka>().WithMany().HasForeignKey(x => x.ImportDavkaID)
                    .OnDelete(DeleteBehavior.Restrict);
            }
            e.HasIndex(x => new { x.Stav, x.PrijatoDatumCas });
            e.HasIndex(x => new { x.RodneCislo, x.CourseId });
        });

        mb.Entity<ImportDavka>(e =>
        {
            e.ToTable("ImportDavka");
            e.HasKey(x => x.ImportDavkaID);
            e.Property(x => x.Zdroj).HasMaxLength(100).IsRequired();
            e.Property(x => x.Typ).HasMaxLength(10).IsRequired();
            e.Property(x => x.DavkaID).HasMaxLength(200).IsRequired();
            e.Property(x => x.HashSouboru).HasMaxLength(64);
            e.Property(x => x.Stav).HasMaxLength(20).IsRequired();
            e.Property(x => x.SouborAkce).HasMaxLength(500);
            e.Property(x => x.PrijatoDatumCas).HasColumnType("DATETIME2(0)");
            e.HasIndex(x => x.PrijatoDatumCas);
            e.HasIndex(x => x.HashSouboru);
        });
    }

    private static void ConfigureAudit<T>(Microsoft.EntityFrameworkCore.Metadata.Builders.EntityTypeBuilder<T> e)
        where T : AuditableEntity
    {
        e.Property(x => x.VytvorenoKym).HasMaxLength(100).IsRequired();
        e.Property(x => x.VytvorenoDatumCas).HasColumnType("DATETIME2(0)");
        e.Property(x => x.ZmenenoKym).HasMaxLength(100);
        e.Property(x => x.ZmenenoDatumCas).HasColumnType("DATETIME2(0)");
    }
}
