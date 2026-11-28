using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>
/// Builds the table of plans: how many series each physicist (or doctor) worked on, split by the
/// irradiation techniques used in the courses of those series.
/// </summary>
public class GetPlanStatisticsHandler : IRequestHandler<GetPlanStatisticsQuery, PlanStatisticsDto>
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetPlanStatisticsHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetPlanStatisticsHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Counts the series that are not deleted. A series belongs to its planning physicist (or, without one,
    /// to the physicist who downloaded it); for doctors it belongs to the contouring doctor.
    /// </summary>
    /// <param name="q">The treatment start period and whose plans are counted.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The table with one row per worker and a total row.</returns>
    public async Task<PlanStatisticsDto> Handle(GetPlanStatisticsQuery q, CancellationToken ct)
    {
        bool countPhysicists = q.Typ != PlanStatisticsTyp.Lekari;
        UzivatelRole targetRole = countPhysicists ? UzivatelRole.Fyzik : UzivatelRole.Lekar;

        IQueryable<Serie> seriesQuery = _db.Serie
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => !s.Odstraneno);

        if (q.Od.HasValue)
        {
            seriesQuery = seriesQuery.Where(s => s.ZahajeniDatum >= q.Od.Value);
        }

        if (q.Do.HasValue)
        {
            seriesQuery = seriesQuery.Where(s => s.ZahajeniDatum <= q.Do.Value);
        }

        List<Serie> allSeries = await seriesQuery.ToListAsync(ct);

        // Load the active courses with their technique in a separate query to avoid EF Core filtered-include limitations.
        List<int> seriesIds = allSeries.Select(s => s.SerieID).ToList();
        List<Kurz> courses = seriesIds.Count > 0
            ? await _db.Kurzy
                .Where(k => seriesIds.Contains(k.SerieID) && k.Aktivni)
                .Include(k => k.Technika)
                .ToListAsync(ct)
            : [];

        Dictionary<int, List<Kurz>> coursesBySeries = courses
            .GroupBy(k => k.SerieID)
            .ToDictionary(g => g.Key, g => g.ToList());

        List<string> activeTechniqueNames = await _db.Techniky
            .Where(t => t.Aktivni)
            .Select(t => t.Name)
            .ToListAsync(ct);

        // User identifier → the user's name, the number of series per technique and the number of series
        // that have no course with a technique (column "Nevyplněno").
        var tallies = new Dictionary<int, UserTally>();
        foreach (Serie series in allSeries)
        {
            Uzivatel? user = countPhysicists
                ? (series.PlanovaniUzivatel ?? series.StazeniUzivatel)
                : series.KonturaceUzivatel;
            if (user is null || user.Role != targetRole)
            {
                continue;
            }

            if (!tallies.TryGetValue(user.UzivatelID, out UserTally? tally))
            {
                tally = new UserTally(user.FullName);
                tallies[user.UzivatelID] = tally;
            }

            List<string> usedTechniques = coursesBySeries.GetValueOrDefault(series.SerieID, [])
                .Where(course => course.Technika != null)
                .Select(course => course.Technika!.Name)
                .Distinct(StringComparer.Ordinal)
                .ToList();
            if (usedTechniques.Count == 0)
            {
                tally.Unfilled++;
            }

            foreach (string technique in usedTechniques)
            {
                tally.Counts[technique] = tally.Counts.GetValueOrDefault(technique) + 1;
            }
        }

        // A column for every active technique, plus every technique that was really used: a technique that has
        // been deactivated since must not make its series disappear from the table.
        List<string> techniqueNames = activeTechniqueNames
            .Concat(tallies.Values.SelectMany(tally => tally.Counts.Keys))
            .Distinct(StringComparer.Ordinal)
            .OrderBy(name => name, StringComparer.CurrentCulture)
            .ToList();

        List<PlanStatRow> rows = tallies.Values
            .OrderBy(tally => tally.Name, StringComparer.CurrentCulture)
            .Select(tally =>
            {
                Dictionary<string, int> counts = techniqueNames.ToDictionary(name => name, name => tally.Counts.GetValueOrDefault(name));
                return new PlanStatRow(tally.Name, counts, tally.Unfilled, counts.Values.Sum() + tally.Unfilled);
            })
            .ToList();

        PlanStatRow? total = null;
        if (rows.Count > 0)
        {
            Dictionary<string, int> totalCounts = techniqueNames.ToDictionary(name => name, name => rows.Sum(row => row.TechnikyCounts.GetValueOrDefault(name, 0)));
            int totalUnfilled = rows.Sum(row => row.Nevyplneno);
            int grandTotal = rows.Sum(row => row.Celkem);
            total = new PlanStatRow("Celkem", totalCounts, totalUnfilled, grandTotal);
        }

        return new PlanStatisticsDto(techniqueNames, rows, total);
    }

    private sealed class UserTally(string name)
    {
        public string Name { get; } = name;

        public Dictionary<string, int> Counts { get; } = new(StringComparer.Ordinal);

        public int Unfilled { get; set; }
    }
}
