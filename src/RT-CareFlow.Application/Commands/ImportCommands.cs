using MediatR;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Commands;

/// <summary>
/// Stores records received from an external system as pending import rows and logs the batch.
/// Never creates patients or series — that requires operator confirmation.
/// </summary>
/// <param name="Zdroj">The source system: the API key name (for example "ARIA") or the configured name of the CSV source.</param>
/// <param name="DavkaId">The batch identifier: the file name, or the <c>X-Request-Id</c> of the API request.</param>
/// <param name="Polozky">The received records, kept as raw strings so that invalid ones can be logged too.</param>
/// <param name="Typ">The channel the batch arrived through.</param>
/// <param name="HashSouboru">The SHA-256 hash of the CSV file (<c>null</c> for API).</param>
/// <example>
/// <code>
/// var items = new[] { new ImportPacientItem("9001011234", "Novák", "Jan", "C2.1", "2026-11-30") };
/// ImportPrijemDto receipt = await sender.Send(new PrijmoutImportCommand("ARIA", "request-42", items), cancellationToken);
/// </code>
/// </example>
public record PrijmoutImportCommand(
    string Zdroj,
    string DavkaId,
    IReadOnlyList<ImportPacientItem> Polozky,
    ImportDavkaTyp Typ = ImportDavkaTyp.API,
    string? HashSouboru = null) : IRequest<ImportPrijemDto>;

/// <summary>Logs a batch that could not be read at all (for example a CSV file with a wrong header).</summary>
/// <param name="Zdroj">The source system.</param>
/// <param name="Typ">The channel the batch arrived through.</param>
/// <param name="DavkaId">The batch identifier, for a CSV batch the file name.</param>
/// <param name="HashSouboru">The SHA-256 hash of the file; the same content is not reported again.</param>
/// <param name="Chyba">The reason why the batch could not be read, shown to the operator.</param>
public record ZalogovatChybnouDavkuCommand(
    string Zdroj,
    ImportDavkaTyp Typ,
    string DavkaId,
    string? HashSouboru,
    string Chyba) : IRequest<int>;

/// <summary>Operator confirmed these rows: create patients/series according to the import rules.</summary>
/// <param name="Ids">The identifiers of the import rows to process.</param>
/// <example>
/// <code>
/// IReadOnlyList&lt;ImportZpracovaniVysledekDto&gt; outcomes =
///     await sender.Send(new ZpracovatImportCommand([12, 13]), cancellationToken);
/// </code>
/// </example>
public record ZpracovatImportCommand(IReadOnlyList<int> Ids) : IRequest<IReadOnlyList<ImportZpracovaniVysledekDto>>;

/// <summary>Operator rejected these rows: nothing is created.</summary>
/// <param name="Ids">The identifiers of the import rows to reject.</param>
public record ZamitnoutImportCommand(IReadOnlyList<int> Ids) : IRequest<IReadOnlyList<ImportZpracovaniVysledekDto>>;

/// <summary>
/// Operator asks to read a failed CSV file again (for example after the cause was fixed outside the file).
/// The file is picked up on the next folder check.
/// </summary>
/// <param name="ImportDavkaId">The identifier of the logged batch whose file should be read again.</param>
public record ZnovuNacistDavkuCommand(int ImportDavkaId) : IRequest<ImportDavkaDto>;
