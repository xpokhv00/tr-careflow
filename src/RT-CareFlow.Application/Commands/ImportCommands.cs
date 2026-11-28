using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>
/// Stores records received from an external system as pending import rows and logs the batch.
/// Never creates patients or series — that requires operator confirmation.
/// </summary>
/// <param name="Typ">"API" or "CSV".</param>
/// <param name="HashSouboru">SHA-256 of the CSV file (null for API).</param>
public record PrijmoutImportCommand(
    string Zdroj,
    string DavkaId,
    IReadOnlyList<ImportPacientItem> Polozky,
    string Typ = "API",
    string? HashSouboru = null
) : IRequest<ImportPrijemDto>;

/// <summary>Logs a batch that could not be read at all (e.g. a CSV file with a wrong header).</summary>
public record ZalogovatChybnouDavkuCommand(
    string Zdroj,
    string Typ,
    string DavkaId,
    string? HashSouboru,
    string Chyba
) : IRequest<int>;

/// <summary>Operator confirmed these rows: create patients/series according to the import rules.</summary>
public record ZpracovatImportCommand(IReadOnlyList<int> Ids) : IRequest<IReadOnlyList<ImportZpracovaniVysledekDto>>;

/// <summary>Operator rejected these rows: nothing is created.</summary>
public record ZamitnoutImportCommand(IReadOnlyList<int> Ids) : IRequest<IReadOnlyList<ImportZpracovaniVysledekDto>>;

/// <summary>
/// Operator asks to read a failed CSV file again (e.g. after the cause was fixed outside the file).
/// The file is picked up on the next folder check.
/// </summary>
public record ZnovuNacistDavkuCommand(int ImportDavkaId) : IRequest<ImportDavkaDto>;
