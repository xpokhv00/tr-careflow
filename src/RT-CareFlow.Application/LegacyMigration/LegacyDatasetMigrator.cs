using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>
/// Takes a <see cref="LegacyDataset"/> over into this system.
/// <para>
/// The migration is repeatable: every migrated record remembers its legacy identifier, so running the
/// migration again only adds what is new and updates what changed in the legacy system. Records that
/// somebody has edited here since are never overwritten.
/// </para>
/// <para>
/// Changes are only staged on the database context; the caller decides whether to save or discard them.
/// </para>
/// </summary>
/// <example>
/// <code>
/// var report = new LegacyMigrationReport();
/// await migrator.MigrateAsync(dataset, report, cancellationToken);
/// await db.SaveChangesAsync(cancellationToken);
/// </code>
/// </example>
public sealed class LegacyDatasetMigrator
{
    /// <summary>Audit name written to records created or updated by the migration.</summary>
    public const string AuditActor = "LEGACY";

    /// <summary>Audit name written by the scripts of the application itself, for example the seed script.</summary>
    private const string ScriptActor = "SYSTEM";

    private const int CodebookNameMaxLength = 100;
    private const int PersonNameMaxLength = 100;
    private const int SeriesNameMaxLength = 255;
    private const int CourseNameMaxLength = 255;

    private readonly IAppDbContext _db;
    private readonly TimeProvider _clock;
    private readonly TimeZoneInfo _sourceTimeZone;

    /// <summary>Initializes a new instance of the <see cref="LegacyDatasetMigrator"/> class.</summary>
    /// <param name="db">The database context the changes are staged on.</param>
    /// <param name="clock">Source of the current time.</param>
    /// <param name="options">Migration settings.</param>
    public LegacyDatasetMigrator(IAppDbContext db, TimeProvider clock, IOptions<LegacyMigrationOptions> options)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(clock);
        ArgumentNullException.ThrowIfNull(options);

        _db = db;
        _clock = clock;
        _sourceTimeZone = TimeZoneInfo.FindSystemTimeZoneById(options.Value.SourceTimeZone);
    }

    /// <summary>Stages the creation and update of every record of the dataset.</summary>
    /// <param name="dataset">The legacy data.</param>
    /// <param name="report">Receives the counters and issues of the run.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>A task that completes when all changes are staged.</returns>
    public async Task MigrateAsync(LegacyDataset dataset, LegacyMigrationReport report, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(dataset);
        ArgumentNullException.ThrowIfNull(report);

        var pass = new Pass(report, TruncateToSeconds(_clock.GetUtcNow().UtcDateTime), _sourceTimeZone);

        report.CountRead(LegacyEntityType.Urychlovac, dataset.Accelerators.Count);
        report.CountRead(LegacyEntityType.Technika, dataset.Techniques.Count);
        report.CountRead(LegacyEntityType.Lokalita, dataset.Locations.Count);
        report.CountRead(LegacyEntityType.Uzivatel, dataset.Physicists.Count + dataset.Doctors.Count);
        report.CountRead(LegacyEntityType.Pacient, dataset.Patients.Count);
        report.CountRead(LegacyEntityType.Serie, dataset.Series.Count);
        report.CountRead(LegacyEntityType.Kurz, dataset.Courses.Count);

        Dictionary<int, Urychlovac> accelerators = MigrateAccelerators(pass, dataset.Accelerators, await _db.Urychlovace.ToListAsync(cancellationToken));
        Dictionary<int, Technika> techniques = MigrateTechniques(pass, dataset.Techniques, await _db.Techniky.ToListAsync(cancellationToken));
        Dictionary<int, Lokalita> locations = MigrateLocations(pass, dataset.Locations, await _db.Lokality.ToListAsync(cancellationToken));

        List<Uzivatel> users = await _db.Uzivatele.ToListAsync(cancellationToken);
        Dictionary<int, Uzivatel> physicists = MigrateStaff(pass, dataset.Physicists, users, UzivatelRole.Fyzik);
        Dictionary<int, Uzivatel> doctors = MigrateStaff(pass, dataset.Doctors, users, UzivatelRole.Lekar);

        Dictionary<int, Pacient> patients = MigratePatients(pass, dataset.Patients, await _db.Pacienti.ToListAsync(cancellationToken));
        Dictionary<int, Serie> series = MigrateSeries(
            pass, dataset.Series, await _db.Serie.ToListAsync(cancellationToken), patients, physicists, doctors);
        MigrateCourses(
            pass, dataset.Courses, await _db.Kurzy.ToListAsync(cancellationToken), series, locations, techniques, accelerators);
    }

    private Dictionary<int, Urychlovac> MigrateAccelerators(Pass pass, IReadOnlyList<LegacyCodebookItem> items, List<Urychlovac> existing)
    {
        const LegacyEntityType Type = LegacyEntityType.Urychlovac;
        Dictionary<int, Urychlovac> byLegacyId = IndexByLegacyId(existing);

        return pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id)
                ?? existing.FirstOrDefault(entity => entity.LegacyID is null && entity.UrychlovacID == item.Id && SameText(entity.Name, item.Name)),
            (item, _) => pass.RequireText(Type, item.Id, "název", item.Name, CodebookNameMaxLength) is not string name
                ? null
                : (entity, changes) =>
                {
                    changes.Set(entity.Name, name, value => entity.Name = value);
                    changes.Set(entity.Note, item.Note, value => entity.Note = value);
                    changes.Set(entity.Aktivni, item.IsActive, value => entity.Aktivni = value);
                },
            () => _db.Urychlovace.Add(new Urychlovac()).Entity);
    }

    private Dictionary<int, Lokalita> MigrateLocations(Pass pass, IReadOnlyList<LegacyCodebookItem> items, List<Lokalita> existing)
    {
        const LegacyEntityType Type = LegacyEntityType.Lokalita;
        Dictionary<int, Lokalita> byLegacyId = IndexByLegacyId(existing);

        return pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id)
                ?? existing.FirstOrDefault(entity => entity.LegacyID is null && entity.LokalitaID == item.Id && SameText(entity.Name, item.Name)),
            (item, _) => pass.RequireText(Type, item.Id, "název", item.Name, CodebookNameMaxLength) is not string name
                ? null
                : (entity, changes) =>
                {
                    changes.Set(entity.Name, name, value => entity.Name = value);
                    changes.Set(entity.Note, item.Note, value => entity.Note = value);
                    changes.Set(entity.Aktivni, item.IsActive, value => entity.Aktivni = value);
                },
            () => _db.Lokality.Add(new Lokalita()).Entity);
    }

    private Dictionary<int, Technika> MigrateTechniques(Pass pass, IReadOnlyList<LegacyTechnique> items, List<Technika> existing)
    {
        const LegacyEntityType Type = LegacyEntityType.Technika;
        Dictionary<int, Technika> byLegacyId = IndexByLegacyId(existing);

        return pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id)
                ?? existing.FirstOrDefault(entity => entity.LegacyID is null && entity.TechnikaID == item.Id && SameText(entity.Name, item.Name)),
            (item, _) => pass.RequireText(Type, item.Id, "název", item.Name, CodebookNameMaxLength) is not string name
                ? null
                : (entity, changes) =>
                {
                    changes.Set(entity.Name, name, value => entity.Name = value);
                    changes.Set(entity.Note, item.Note, value => entity.Note = value);
                    changes.Set(entity.PlanningDays, item.PlanningDays, value => entity.PlanningDays = value);
                    changes.Set(entity.Aktivni, item.IsActive, value => entity.Aktivni = value);
                    changes.Set(entity.RequiresVerification, item.RequiresVerification, value => entity.RequiresVerification = value);
                },
            () => _db.Techniky.Add(new Technika()).Entity);
    }

    /// <summary>
    /// The legacy system keeps physicists and doctors in two tables with overlapping identifiers;
    /// here they are one table told apart by the role, so a legacy identifier is unique only within a role.
    /// </summary>
    private Dictionary<int, Uzivatel> MigrateStaff(Pass pass, IReadOnlyList<LegacyStaffMember> items, List<Uzivatel> users, UzivatelRole role)
    {
        const LegacyEntityType Type = LegacyEntityType.Uzivatel;
        Dictionary<int, Uzivatel> byLegacyId = IndexByLegacyId(users.Where(user => user.Role == role));

        return pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id) ?? FindUnlinkedUser(users, role, item),
            (item, _) =>
            {
                if (pass.RequireText(Type, item.Id, "příjmení", item.LastName, PersonNameMaxLength) is not string lastName)
                {
                    return null;
                }

                // The legacy system has entries without a first name that are in real use,
                // for example the pseudo-physicist "Zrušeno" assigned to cancelled plans.
                string firstName = pass.OptionalText(Type, item.Id, "jméno", item.FirstName, PersonNameMaxLength) ?? string.Empty;

                return (entity, changes) =>
                {
                    changes.Set(entity.LastName, lastName, value => entity.LastName = value);
                    changes.Set(entity.FirstName, firstName, value => entity.FirstName = value);
                    changes.Set(entity.Role, role, value => entity.Role = value);
                    changes.Set(entity.Aktivni, item.IsActive, value => entity.Aktivni = value);
                };
            },
            () =>
            {
                Uzivatel user = _db.Uzivatele.Add(new Uzivatel()).Entity;
                users.Add(user);
                return user;
            });
    }

    private Dictionary<int, Pacient> MigratePatients(Pass pass, IReadOnlyList<LegacyPatient> items, List<Pacient> existing)
    {
        const LegacyEntityType Type = LegacyEntityType.Pacient;
        Dictionary<int, Pacient> byLegacyId = IndexByLegacyId(existing);
        Dictionary<string, Pacient> byBirthNumber = existing
            .GroupBy(patient => BirthNumber.Normalize(patient.RodneCislo), StringComparer.Ordinal)
            .ToDictionary(group => group.Key, group => group.First(), StringComparer.Ordinal);
        var migrated = new HashSet<Pacient>();

        return pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id) ?? byBirthNumber.GetValueOrDefault(BirthNumber.Normalize(item.BirthNumber)),
            (item, found) =>
            {
                string birthNumber = BirthNumber.Normalize(item.BirthNumber);
                if (!BirthNumber.IsValid(birthNumber))
                {
                    pass.Report.Reject(Type, item.Id, LegacyIssueCode.InvalidBirthNumber,
                        $"Rodné číslo '{item.BirthNumber}' pacienta {item.LastName} {item.FirstName} nemá 10 číslic. Pacient ani jeho série nebyly převedeny.");
                    return null;
                }

                if (byBirthNumber.TryGetValue(birthNumber, out Pacient? owner) && found is not null && owner != found)
                {
                    pass.Report.Reject(Type, item.Id, LegacyIssueCode.InvalidValue,
                        $"Rodné číslo {birthNumber} již patří jinému pacientovi ({owner.FullName}). Pacient nebyl převeden.");
                    return null;
                }

                string? lastName = pass.RequireText(Type, item.Id, "příjmení", item.LastName, PersonNameMaxLength);
                string? firstName = lastName is null ? null : pass.RequireText(Type, item.Id, "jméno", item.FirstName, PersonNameMaxLength);
                if (lastName is null || firstName is null)
                {
                    return null;
                }

                if (found is not null && !migrated.Add(found))
                {
                    if (!SameText(found.LastName, lastName) || !SameText(found.FirstName, firstName))
                    {
                        pass.Report.Warn(Type, item.Id, LegacyIssueCode.NameMismatch,
                            $"Pacient s rodným číslem {birthNumber} je ve starém systému veden i jako {lastName} {firstName}; ponecháno jméno {found.FullName}.");
                    }

                    return (_, _) => { };
                }

                return (entity, changes) =>
                {
                    changes.Set(entity.RodneCislo, birthNumber, value => entity.RodneCislo = value);
                    changes.Set(entity.LastName, lastName, value => entity.LastName = value);
                    changes.Set(entity.FirstName, firstName, value => entity.FirstName = value);
                    byBirthNumber[birthNumber] = entity;
                    migrated.Add(entity);
                };
            },
            () => _db.Pacienti.Add(new Pacient()).Entity);
    }

    private Dictionary<int, Serie> MigrateSeries(
        Pass pass,
        IReadOnlyList<LegacySeries> items,
        List<Serie> existing,
        Dictionary<int, Pacient> patients,
        Dictionary<int, Uzivatel> physicists,
        Dictionary<int, Uzivatel> doctors)
    {
        const LegacyEntityType Type = LegacyEntityType.Serie;
        Dictionary<int, Serie> byLegacyId = IndexByLegacyId(existing);

        return pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id) ?? FindUnlinkedSeries(existing, patients, item),
            (item, found) =>
            {
                if (item.PatientId is not int patientId || !patients.TryGetValue(patientId, out Pacient? patient))
                {
                    pass.Report.Reject(Type, item.Id, LegacyIssueCode.OrphanedRecord,
                        $"Série {item.Name} odkazuje na pacienta {item.PatientId}, který nebyl převeden. Série nebyla převedena.");
                    return null;
                }

                if (pass.RequireText(Type, item.Id, "název", item.Name, SeriesNameMaxLength) is not string name)
                {
                    return null;
                }

                Uzivatel? downloadedBy = pass.Resolve(Type, item.Id, "fyzika (staženo)", item.DownloadedById, physicists);
                Uzivatel? contouredBy = pass.Resolve(Type, item.Id, "lékaře (konturace)", item.ContouredById, doctors);
                Uzivatel? plannedBy = pass.Resolve(Type, item.Id, "fyzika (plánuje)", item.PlannedById, physicists);
                DateTime? downloadedAt = pass.StepTimestamp(downloadedBy, item.DownloadedAtLocal, found?.StazeniUzivatelID, found?.StazenoDatumCas);
                DateTime? contouredAt = pass.StepTimestamp(contouredBy, item.ContouredAtLocal, found?.KonturaceUzivatelID, found?.KonturaceDatumCas);
                DateTime? plannedAt = pass.StepTimestamp(plannedBy, item.PlannedAtLocal, found?.PlanovaniUzivatelID, found?.PlanovaniDatumCas);

                return (entity, changes) =>
                {
                    changes.SetReference(entity.PacientID, patient, patient.PacientID, value => entity.Pacient = value!);
                    changes.Set(entity.Name, name, value => entity.Name = value);
                    changes.Set(entity.CtSimDatum, item.CtSimulationDate, value => entity.CtSimDatum = value);
                    changes.SetReference(entity.StazeniUzivatelID, downloadedBy, downloadedBy?.UzivatelID, value =>
                    {
                        entity.StazeniUzivatel = value;
                        entity.StazeniUzivatelID = value is null ? null : entity.StazeniUzivatelID;
                    });
                    changes.Set(entity.StazenoDatumCas, downloadedAt, value => entity.StazenoDatumCas = value);
                    changes.SetReference(entity.KonturaceUzivatelID, contouredBy, contouredBy?.UzivatelID, value =>
                    {
                        entity.KonturaceUzivatel = value;
                        entity.KonturaceUzivatelID = value is null ? null : entity.KonturaceUzivatelID;
                    });
                    changes.Set(entity.KonturaceDatumCas, contouredAt, value => entity.KonturaceDatumCas = value);
                    changes.Set(entity.ZahajeniDatum, item.TreatmentStartDate, value => entity.ZahajeniDatum = value);
                    changes.Set(entity.ZakresleniDatum, item.ContouringDate, value => entity.ZakresleniDatum = value);
                    changes.SetReference(entity.PlanovaniUzivatelID, plannedBy, plannedBy?.UzivatelID, value =>
                    {
                        entity.PlanovaniUzivatel = value;
                        entity.PlanovaniUzivatelID = value is null ? null : entity.PlanovaniUzivatelID;
                    });
                    changes.Set(entity.PlanovaniDatumCas, plannedAt, value => entity.PlanovaniDatumCas = value);
                    changes.Set(entity.Archivovano, item.IsArchived, value => entity.Archivovano = value);
                    changes.Set(entity.Odstraneno, item.IsDeleted, value => entity.Odstraneno = value);
                    changes.Set(entity.Note, item.Note, value => entity.Note = value);
                };
            },
            () => _db.Serie.Add(new Serie()).Entity);
    }

    private void MigrateCourses(
        Pass pass,
        IReadOnlyList<LegacyCourse> items,
        List<Kurz> existing,
        Dictionary<int, Serie> series,
        Dictionary<int, Lokalita> locations,
        Dictionary<int, Technika> techniques,
        Dictionary<int, Urychlovac> accelerators)
    {
        const LegacyEntityType Type = LegacyEntityType.Kurz;
        Dictionary<int, Kurz> byLegacyId = IndexByLegacyId(existing);

        pass.Migrate(
            Type,
            items,
            item => item.Id,
            item => item.CreatedAtLocal,
            item => byLegacyId.GetValueOrDefault(item.Id)
                ?? existing.FirstOrDefault(entity => entity.LegacyID is null
                    && entity.KurzID == item.Id
                    && SameText(entity.Name, item.Name)
                    && item.SeriesId is int seriesId
                    && series.TryGetValue(seriesId, out Serie? parent)
                    && parent.SerieID == entity.SerieID),
            (item, _) =>
            {
                if (item.SeriesId is not int seriesId || !series.TryGetValue(seriesId, out Serie? parent))
                {
                    pass.Report.Reject(Type, item.Id, LegacyIssueCode.OrphanedRecord,
                        $"Kurz {item.Name} odkazuje na sérii {item.SeriesId}, která nebyla převedena. Kurz nebyl převeden.");
                    return null;
                }

                if (pass.RequireText(Type, item.Id, "název", item.Name, CourseNameMaxLength) is not string name)
                {
                    return null;
                }

                Lokalita? location = pass.Resolve(Type, item.Id, "lokalitu", item.LocationId, locations);
                Technika? technique = pass.Resolve(Type, item.Id, "techniku", item.TechniqueId, techniques);
                Urychlovac? accelerator = pass.Resolve(Type, item.Id, "urychlovač", item.AcceleratorId, accelerators);

                return (entity, changes) =>
                {
                    changes.SetReference(entity.SerieID, parent, parent.SerieID, value => entity.Serie = value!);
                    changes.Set(entity.Name, name, value => entity.Name = value);
                    changes.SetReference(entity.LokalitaID, location, location?.LokalitaID, value =>
                    {
                        entity.Lokalita = value;
                        entity.LokalitaID = value is null ? null : entity.LokalitaID;
                    });
                    changes.SetReference(entity.TechnikaID, technique, technique?.TechnikaID, value =>
                    {
                        entity.Technika = value;
                        entity.TechnikaID = value is null ? null : entity.TechnikaID;
                    });
                    changes.SetReference(entity.UrychlovacID, accelerator, accelerator?.UrychlovacID, value =>
                    {
                        entity.Urychlovac = value;
                        entity.UrychlovacID = value is null ? null : entity.UrychlovacID;
                    });
                    changes.Set(entity.Naplanovano, item.IsPlanned, value => entity.Naplanovano = value);
                    changes.Set(entity.Overeno, item.IsVerified, value => entity.Overeno = value);
                    changes.Set(entity.Aktivni, item.IsActive, value => entity.Aktivni = value);
                    changes.Set(entity.Note, item.Note, value => entity.Note = value);
                };
            },
            () => _db.Kurzy.Add(new Kurz()).Entity);
    }

    /// <summary>
    /// A user who was entered here by hand before the migration is linked to the legacy record instead of
    /// being duplicated, but only when exactly one user of that role has the same name.
    /// </summary>
    private static Uzivatel? FindUnlinkedUser(List<Uzivatel> users, UzivatelRole role, LegacyStaffMember item)
    {
        List<Uzivatel> candidates = users
            .Where(user => user.LegacyID is null
                && user.UzivatelID != 0
                && user.Role == role
                && SameText(user.LastName, item.LastName)
                && SameText(user.FirstName, item.FirstName))
            .Take(2)
            .ToList();

        return candidates.Count == 1 ? candidates[0] : null;
    }

    /// <summary>
    /// A series that already exists here for the same patient under the same name (for example created by
    /// the import from an external system) is the same treatment, so it is linked rather than duplicated.
    /// </summary>
    private static Serie? FindUnlinkedSeries(List<Serie> existing, Dictionary<int, Pacient> patients, LegacySeries item)
    {
        if (item.PatientId is not int patientId
            || !patients.TryGetValue(patientId, out Pacient? patient)
            || patient.PacientID == 0)
        {
            return null;
        }

        return existing
            .Where(series => series.LegacyID is null && series.PacientID == patient.PacientID && SameText(series.Name, item.Name))
            .OrderBy(series => series.SerieID)
            .FirstOrDefault();
    }

    private static Dictionary<int, TEntity> IndexByLegacyId<TEntity>(IEnumerable<TEntity> entities)
        where TEntity : ILegacyTracked =>
        entities
            .Where(entity => entity.LegacyID.HasValue)
            .GroupBy(entity => entity.LegacyID!.Value)
            .ToDictionary(group => group.Key, group => group.First());

    private static bool SameText(string? left, string? right) =>
        string.Equals((left ?? string.Empty).Trim(), (right ?? string.Empty).Trim(), StringComparison.OrdinalIgnoreCase);

    private static DateTime TruncateToSeconds(DateTime value) =>
        new(value.Ticks - (value.Ticks % TimeSpan.TicksPerSecond), value.Kind);

    /// <summary>The values a record should have, compared with what it has now; applied only when allowed.</summary>
    private sealed class ChangeSet
    {
        private readonly List<Action> _assignments = [];

        public bool HasChanges => _assignments.Count > 0;

        public void Set<TValue>(TValue current, TValue desired, Action<TValue> assign)
        {
            if (!EqualityComparer<TValue>.Default.Equals(current, desired))
            {
                _assignments.Add(() => assign(desired));
            }
        }

        /// <summary>
        /// Compares a foreign key with the record it should point to. A record created in this run has no
        /// key yet (zero), so it can never equal the current foreign key.
        /// </summary>
        public void SetReference<TReference>(int? currentId, TReference? desired, int? desiredId, Action<TReference?> assign)
            where TReference : class
        {
            bool same = desired is null ? currentId is null or 0 : desiredId is > 0 && currentId == desiredId;
            if (!same)
            {
                _assignments.Add(() => assign(desired));
            }
        }

        public void Apply() => _assignments.ForEach(assignment => assignment());
    }

    /// <summary>State and rules shared by all record kinds during one migration run.</summary>
    private sealed class Pass(LegacyMigrationReport report, DateTime now, TimeZoneInfo sourceTimeZone)
    {
        public LegacyMigrationReport Report => report;

        public Dictionary<int, TEntity> Migrate<TLegacy, TEntity>(
            LegacyEntityType type,
            IEnumerable<TLegacy> items,
            Func<TLegacy, int> idOf,
            Func<TLegacy, DateTime?> createdAtOf,
            Func<TLegacy, TEntity?> find,
            Func<TLegacy, TEntity?, Action<TEntity, ChangeSet>?> plan,
            Func<TEntity> create)
            where TEntity : AuditableEntity, ILegacyTracked
        {
            var migrated = new Dictionary<int, TEntity>();
            foreach (TLegacy item in items)
            {
                int legacyId = idOf(item);
                if (migrated.ContainsKey(legacyId))
                {
                    report.Reject(type, legacyId, LegacyIssueCode.DuplicateLegacyId,
                        $"Identifikátor {legacyId} se ve zdrojových datech opakuje; použit byl jen první záznam.");
                    continue;
                }

                TEntity? found = find(item);
                Action<TEntity, ChangeSet>? describe = plan(item, found);
                if (describe is null)
                {
                    continue;
                }

                migrated[legacyId] = found is null
                    ? Create(type, legacyId, createdAtOf(item), describe, create)
                    : Update(type, legacyId, found, describe);
            }

            return migrated;
        }

        public string? RequireText(LegacyEntityType type, int legacyId, string label, string? value, int maxLength)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                report.Reject(type, legacyId, LegacyIssueCode.MissingRequiredValue,
                    $"Záznam {legacyId} nemá vyplněný údaj {label} a nebyl převeden.");
                return null;
            }

            return OptionalText(type, legacyId, label, value, maxLength);
        }

        public string? OptionalText(LegacyEntityType type, int legacyId, string label, string? value, int maxLength)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }

            string text = value.Trim();
            if (text.Length <= maxLength)
            {
                return text;
            }

            report.Warn(type, legacyId, LegacyIssueCode.ValueTruncated,
                $"Údaj {label} záznamu {legacyId} byl zkrácen na {maxLength} znaků.");
            return text[..maxLength];
        }

        public TReference? Resolve<TReference>(
            LegacyEntityType type,
            int legacyId,
            string label,
            int? referenceId,
            Dictionary<int, TReference> references)
            where TReference : class
        {
            if (referenceId is not int id)
            {
                return null;
            }

            if (references.TryGetValue(id, out TReference? reference))
            {
                return reference;
            }

            report.Warn(type, legacyId, LegacyIssueCode.MissingReference,
                $"Záznam {legacyId} odkazuje na {label} s identifikátorem {id}, který ve starých datech není; odkaz zůstal prázdný.");
            return null;
        }

        /// <summary>
        /// A workflow step counts as done only with a timestamp, yet the legacy system records just who did it.
        /// Without a legacy timestamp the step keeps the one it already has, or gets the time of the migration.
        /// A step nobody is assigned to has no timestamp.
        /// </summary>
        public DateTime? StepTimestamp(Uzivatel? assignee, DateTime? legacyLocal, int? currentAssigneeId, DateTime? current)
        {
            if (assignee is null)
            {
                return null;
            }

            bool sameAssignee = assignee.UzivatelID != 0 && assignee.UzivatelID == currentAssigneeId;
            return ToUtc(legacyLocal) ?? (sameAssignee ? current : null) ?? now;
        }

        private TEntity Create<TEntity>(
            LegacyEntityType type,
            int legacyId,
            DateTime? createdAtLocal,
            Action<TEntity, ChangeSet> describe,
            Func<TEntity> create)
            where TEntity : AuditableEntity, ILegacyTracked
        {
            TEntity entity = create();
            var changes = new ChangeSet();
            describe(entity, changes);
            changes.Apply();
            entity.LegacyID = legacyId;
            entity.SetCreated(AuditActor, ToUtc(createdAtLocal) ?? now);
            report.CountCreated(type);
            return entity;
        }

        private TEntity Update<TEntity>(LegacyEntityType type, int legacyId, TEntity entity, Action<TEntity, ChangeSet> describe)
            where TEntity : AuditableEntity, ILegacyTracked
        {
            var changes = new ChangeSet();
            describe(entity, changes);
            entity.LegacyID ??= legacyId;

            if (!changes.HasChanges)
            {
                report.CountUnchanged(type);
            }
            else if (IsOwnedByMigration(entity))
            {
                changes.Apply();
                entity.SetModified(AuditActor);
                report.CountUpdated(type);
            }
            else
            {
                report.CountSkipped(type);
                report.Warn(type, legacyId, LegacyIssueCode.KeptExistingValues,
                    $"Záznam {legacyId} se ve starém systému liší, ale v novém systému byl založen nebo upraven uživatelem; hodnoty nového systému byly ponechány.");
            }

            return entity;
        }

        /// <summary>
        /// Only records that no person has touched may be overwritten by the migration: it created them and
        /// they were changed, if at all, by the migration again or by a script of the application itself
        /// (the seed script stamps the ARIA identifiers of the treatment machines as <c>SYSTEM</c>).
        /// </summary>
        private static bool IsOwnedByMigration(AuditableEntity entity) =>
            entity.VytvorenoKym == AuditActor && entity.ZmenenoKym is null or AuditActor or ScriptActor;

        private DateTime? ToUtc(DateTime? local)
        {
            if (local is not DateTime value)
            {
                return null;
            }

            DateTime unspecified = DateTime.SpecifyKind(value, DateTimeKind.Unspecified);
            if (sourceTimeZone.IsInvalidTime(unspecified))
            {
                unspecified = unspecified.AddHours(1);
            }

            return TimeZoneInfo.ConvertTimeToUtc(unspecified, sourceTimeZone);
        }
    }
}
