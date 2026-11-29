using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Infrastructure.Middleware;

namespace RT_CareFlow.Infrastructure.Persistence;

internal sealed class SqliteDatabaseInitialiser(AppDbContext db, ILogger<SqliteDatabaseInitialiser> logger)
    : IDatabaseInitialiser
{
    public async Task InitialiseAsync(CancellationToken ct = default)
    {
        await SqliteDatabaseSchema.EnsureAsync(db, ct);
        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        var machines = await db.Urychlovace.OrderBy(x => x.UrychlovacID).ToListAsync(ct);
        if (machines.Count == 0)
        {
            db.Urychlovace.AddRange(
                new Urychlovac { Name = "Elekta Versa HD" },
                new Urychlovac { Name = "Varian TrueBeam" },
                new Urychlovac { Name = "Varian Clinac iX" },
                new Urychlovac { Name = "Siemens Artiste" });
        }

        for (var number = 1; number <= 5; number++)
        {
            var name = $"LU{number}";
            var externalId = $"TrueBeam_{name}";
            if (machines.Any(x => string.Equals(x.ExternalID, externalId, StringComparison.OrdinalIgnoreCase)))
                continue;

            var machine = machines.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
            if (machine is null)
                db.Urychlovace.Add(new Urychlovac { Name = name, ExternalID = externalId });
            else if (string.IsNullOrEmpty(machine.ExternalID))
                machine.ExternalID = externalId;
        }

        if (!await db.Techniky.AnyAsync(ct))
        {
            db.Techniky.AddRange(
                new Technika { Name = "3D-CRT", PlanningDays = 3 },
                new Technika { Name = "IMRT", PlanningDays = 5, RequiresVerification = true },
                new Technika { Name = "VMAT", PlanningDays = 5, RequiresVerification = true },
                new Technika { Name = "SBRT", PlanningDays = 7, RequiresVerification = true },
                new Technika { Name = "SRS", PlanningDays = 10, RequiresVerification = true },
                new Technika { Name = "Elektron", PlanningDays = 2 });
        }

        if (!await db.Lokality.AnyAsync(ct))
        {
            string[] names = ["Prso", "Plíce", "Prostata", "Hlava a krk", "Mozek", "Páteř",
                "Břicho a pánev", "Kůže", "Lymfatické uzliny"];
            db.Lokality.AddRange(names.Select(name => new Lokalita { Name = name }));
        }

        if (!await db.Uzivatele.AnyAsync(ct))
        {
            db.Uzivatele.AddRange(
                new Uzivatel
                {
                    LastName = "Novák", FirstName = "Jan", Role = UzivatelRole.Lekar,
                    ExternalID = "lekar1", Email = "jan.novak@nemocnice.cz"
                },
                new Uzivatel
                {
                    LastName = "Horáková", FirstName = "Eva", Role = UzivatelRole.Lekar,
                    ExternalID = "lekar2", Email = "eva.horakova@nemocnice.cz"
                },
                new Uzivatel
                {
                    LastName = "Procházka", FirstName = "Tomáš", Role = UzivatelRole.Fyzik,
                    ExternalID = "fyzik1", Email = "tomas.prochazka@nemocnice.cz"
                },
                new Uzivatel
                {
                    LastName = "Marková", FirstName = "Petra", Role = UzivatelRole.Fyzik,
                    ExternalID = "fyzik2", Email = "petra.markova@nemocnice.cz"
                });
        }

        if (!await db.Uzivatele.AnyAsync(x => x.Role == UzivatelRole.Admin && x.Aktivni, ct)
            && !await db.Uzivatele.AnyAsync(x => x.ExternalID == "admin", ct))
        {
            db.Uzivatele.Add(new Uzivatel
            {
                LastName = "Administrátor", FirstName = "Systém", Role = UzivatelRole.Admin, ExternalID = "admin"
            });
        }

        await db.SaveChangesAsync(ct);

        if (!await db.ApiKlice.AnyAsync(ct))
        {
            // Default API key for FHIR/SQLite mode — value: "local-aria-key"
            db.ApiKlice.Add(new ApiKlic
            {
                Name = "AriaLocal",
                KeyHash = ApiKeyMiddleware.HashKey("local-aria-key"),
                Aktivni = true
            });
            await db.SaveChangesAsync(ct);
        }

        await transaction.CommitAsync(ct);
        logger.LogInformation("SQLite schema and seed data ensured");
    }
}
