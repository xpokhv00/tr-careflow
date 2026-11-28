using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Mapping;

/// <summary>Converts series entities to the shapes returned by the API.</summary>
/// <example>
/// <code>
/// Serie series = await db.Serie
///     .Include(s => s.Pacient)
///     .Include(s => s.StazeniUzivatel)
///     .Include(s => s.KonturaceUzivatel)
///     .Include(s => s.PlanovaniUzivatel)
///     .FirstAsync(s => s.SerieID == id, cancellationToken);
/// SerieListItemDto item = SerieMapper.ToListItem(series);
/// </code>
/// </example>
public static class SerieMapper
{
    /// <summary>Converts a series to a row of the work list.</summary>
    /// <param name="s">The series; its patient and the three workflow workers have to be loaded.</param>
    /// <returns>The list row with the workflow state.</returns>
    public static SerieListItemDto ToListItem(Serie s) => new(
        s.SerieID, s.PacientID, s.Pacient.RodneCislo, s.Pacient.FullName, s.Name,
        s.CtSimDatum, s.ZahajeniDatum, s.OVS, s.EffectiveZakresleniDatum,
        s.Archivovano, s.Odstraneno,
        WorkflowMapper.Map(s),
        s.VytvorenoKym, s.VytvorenoDatumCas, s.ZmenenoKym, s.ZmenenoDatumCas);

    /// <summary>Converts a series to its detail, including the courses that are not deleted.</summary>
    /// <param name="s">The series; its patient, the three workflow workers and the courses with their codebook items have to be loaded.</param>
    /// <returns>The detail of the series.</returns>
    public static SerieDetailDto ToDetail(Serie s) => new(
        s.SerieID, s.PacientID, s.Pacient.RodneCislo, s.Pacient.FullName, s.Name,
        s.CtSimDatum, s.ZahajeniDatum, s.OVS, s.EffectiveZakresleniDatum,
        s.Archivovano, s.Odstraneno, s.Note,
        WorkflowMapper.Map(s),
        s.Kurzy.Where(k => k.Aktivni).Select(KurzMapper.ToDto).ToList(),
        s.VytvorenoKym, s.VytvorenoDatumCas, s.ZmenenoKym, s.ZmenenoDatumCas);
}

/// <summary>Converts course entities to the shape returned by the API.</summary>
public static class KurzMapper
{
    /// <summary>Converts a course, taking the names of its location, technique and accelerator when they are loaded.</summary>
    /// <param name="k">The course.</param>
    /// <returns>The course as returned by the API.</returns>
    public static KurzDto ToDto(Kurz k) => new(
        k.KurzID, k.SerieID, k.Name,
        k.LokalitaID, k.Lokalita?.Name,
        k.TechnikaID, k.Technika?.Name,
        k.UrychlovacID, k.Urychlovac?.Name,
        k.Naplanovano, k.Overeno, k.Aktivni, k.Note,
        k.VytvorenoKym, k.VytvorenoDatumCas, k.ZmenenoKym, k.ZmenenoDatumCas);
}

/// <summary>Converts patient entities to the shape returned by the API.</summary>
public static class PacientMapper
{
    /// <summary>Converts a patient to a list row, which does not carry the birth number.</summary>
    /// <param name="p">The patient.</param>
    /// <returns>The patient as shown in lists.</returns>
    public static PacientDto ToDto(Pacient p) => new(
        p.PacientID, p.LastName, p.FirstName, p.FullName,
        p.VytvorenoKym, p.VytvorenoDatumCas, p.ZmenenoKym, p.ZmenenoDatumCas);
}

/// <summary>Converts worker entities to the shape returned by the API.</summary>
public static class UzivatelMapper
{
    /// <summary>Converts a worker.</summary>
    /// <param name="u">The worker.</param>
    /// <returns>The worker as returned by the API.</returns>
    public static UzivatelDto ToDto(Uzivatel u) => new(
        u.UzivatelID, u.ExternalID, u.LastName, u.FirstName, u.FullName, u.Role, u.Aktivni,
        u.VytvorenoKym, u.VytvorenoDatumCas, u.ZmenenoKym, u.ZmenenoDatumCas);
}

/// <summary>Converts the values of import rows to the shapes returned by the API.</summary>
public static class ImportMapper
{
    /// <summary>
    /// Converts the state of an existing import row to the state reported after the row was confirmed or rejected.
    /// </summary>
    /// <param name="state">The state of the import row.</param>
    /// <returns>The reported state of the same name.</returns>
    /// <exception cref="ArgumentOutOfRangeException">Thrown when <paramref name="state"/> is not a defined state.</exception>
    public static ImportZpracovaniStav ToZpracovaniStav(ImportStav state) => state switch
    {
        ImportStav.Prijato => ImportZpracovaniStav.Prijato,
        ImportStav.Zpracovano => ImportZpracovaniStav.Zpracovano,
        ImportStav.Duplicita => ImportZpracovaniStav.Duplicita,
        ImportStav.Zamitnuto => ImportZpracovaniStav.Zamitnuto,
        ImportStav.Chyba => ImportZpracovaniStav.Chyba,
        _ => throw new ArgumentOutOfRangeException(nameof(state), state, "Unknown state of an import row."),
    };
}
