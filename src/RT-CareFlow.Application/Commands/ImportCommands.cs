using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>
/// Stores records received from an external system as pending import rows.
/// Never creates patients or series — that requires operator confirmation.
/// </summary>
public record PrijmoutImportCommand(
    string Zdroj,
    string DavkaId,
    IReadOnlyList<ImportPacientItem> Polozky
) : IRequest<ImportPrijemDto>;

/// <summary>Operator confirmed these rows: create patients/series according to the import rules.</summary>
public record ZpracovatImportCommand(IReadOnlyList<int> Ids) : IRequest<IReadOnlyList<ImportZpracovaniVysledekDto>>;

/// <summary>Operator rejected these rows: nothing is created.</summary>
public record ZamitnoutImportCommand(IReadOnlyList<int> Ids) : IRequest<IReadOnlyList<ImportZpracovaniVysledekDto>>;
