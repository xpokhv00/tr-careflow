using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Api.Contracts;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// The public API for external systems. Every request has to carry a valid API key in the header
/// <c>X-Api-Key</c>, which is checked by <see cref="ApiKeyMiddleware"/>.
/// </summary>
[ApiController]
[Route("public/v1")]
[ApiExplorerSettings(GroupName = "public")]
public class PublicController : ControllerBase
{
    private static readonly JsonSerializerOptions s_jsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,

        // Accept numbers too, e.g. "patientId": 8611156316
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
        Converters = { new LenientStringConverter() },
    };

    private readonly AppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="PublicController"/> class.</summary>
    /// <param name="db">The database context.</param>
    public PublicController(AppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Returns a list of active series records (paginated), newest first.</summary>
    /// <param name="page">The page number, starting at 1.</param>
    /// <param name="pageSize">The number of series on a page.</param>
    /// <param name="pacientId">Only series of this patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The series that are neither deleted nor archived.</returns>
    [HttpGet("serie")]
    public async Task<ActionResult<PagedResult<SerieListItemDto>>> GetSerie(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        [FromQuery] int? pacientId = null,
        CancellationToken ct = default)
    {
        IQueryable<Serie> query = _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => !s.Odstraneno && !s.Archivovano);

        if (pacientId.HasValue)
        {
            query = query.Where(s => s.PacientID == pacientId.Value);
        }

        (page, pageSize) = Paging.Normalize(page, pageSize);
        int total = await query.CountAsync(ct);
        List<Serie> items = await query
            .OrderByDescending(s => s.VytvorenoDatumCas)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return Ok(new PagedResult<SerieListItemDto>(
            items.Select(SerieMapper.ToListItem).ToList(), total, page, pageSize));
    }

    /// <summary>Looks up a patient by the birth number and returns the patient with the series that are not deleted.</summary>
    /// <param name="rodneCislo">The birth number: 10 digits without the slash.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The patient with the series; <c>404</c> when no patient has this birth number.</returns>
    [HttpGet("pacienti/{rodneCislo}")]
    public async Task<ActionResult<PublicPacientDto>> GetPacientByCislo(string rodneCislo, CancellationToken ct)
    {
        Pacient? patient = await _db.Pacienti
            .Include(p => p.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.StazeniUzivatel)
            .Include(p => p.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.KonturaceUzivatel)
            .Include(p => p.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(p => p.RodneCislo == rodneCislo, ct);

        if (patient is null)
        {
            return NotFound();
        }

        return Ok(new PublicPacientDto(
            patient.PacientID,
            patient.RodneCislo,
            patient.LastName,
            patient.FirstName,
            patient.FullName,
            patient.Serie.Select(SerieMapper.ToListItem).ToList()));
    }

    /// <summary>Inbound webhook: receives the activities of the treatment machines from the external system.</summary>
    /// <param name="payload">The activities to store.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>202</c> with the number of stored activities; <c>400</c> when the body is empty.</returns>
    [HttpPost("lu-aktivity")]
    [ProducesResponseType(typeof(LuAktivityAcceptedDto), StatusCodes.Status202Accepted)]
    public async Task<IActionResult> PostLuAktivity([FromBody] LuAktivitaPayload[] payload, CancellationToken ct)
    {
        if (payload is null || payload.Length == 0)
        {
            return BadRequest("Empty payload");
        }

        foreach (LuAktivitaPayload item in payload)
        {
            // The name and the machine are optional in the payload, but the entity declares them as non-nullable.
            // A missing value is passed through as it is; the database columns allow NULL.
            var entity = new LuAktivita
            {
                AppointmentDateTime = item.AppointmentDateTime,
                ActivityName = item.ActivityName!,
                DimPatientID = item.DimPatientID.GetValueOrDefault(),
                MachineId = item.MachineId!,
            };
            _db.LuAktivity.Add(entity);
        }

        await _db.SaveChangesAsync(ct);
        return Accepted(new LuAktivityAcceptedDto(payload.Length));
    }

    /// <summary>
    /// Receives patients (with their series / course) from an external system.
    /// Body is one object or an array of objects:
    /// { "patientId", "lastName", "firstName", "courseId", "ctSimDate" }.
    /// Records are only stored for operator review — nothing is created until confirmed
    /// via POST /api/v1/importy/zpracovat. Re-sending the same data does not create duplicates.
    /// Optional header X-Request-Id identifies the batch/request in the import log.
    /// </summary>
    /// <param name="body">One patient object or an array of them.</param>
    /// <param name="sender">Sends the import command to its handler.</param>
    /// <param name="requestId">The identifier of the batch chosen by the sender; one is generated when it is missing.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>202</c> with the outcome of every record; <c>400</c> when the body cannot be read as patient records.</returns>
    [HttpPost("import/pacienti")]
    [ProducesResponseType(typeof(ImportPrijemDto), StatusCodes.Status202Accepted)]
    public async Task<ActionResult<ImportPrijemDto>> PostImportPacienti(
        [FromBody] JsonElement body,
        [FromServices] ISender sender,
        [FromHeader(Name = "X-Request-Id")] string? requestId,
        CancellationToken ct)
    {
        List<ImportPacientItem>? items;
        try
        {
            items = body.ValueKind switch
            {
                JsonValueKind.Array => body.Deserialize<List<ImportPacientItem>>(s_jsonOptions),
                JsonValueKind.Object => [body.Deserialize<ImportPacientItem>(s_jsonOptions)!],
                _ => null,
            };
        }
        catch (JsonException ex)
        {
            return BadRequest(new { error = $"Neplatný formát dat: {ex.Message}" });
        }

        if (items is null || items.Count == 0)
        {
            return BadRequest(new { error = "Očekáván objekt pacienta nebo neprázdné pole pacientů" });
        }

        string source = HttpContext.Items[ApiKeyMiddleware.ApiKeyNameItem] as string ?? "API";
        string batchId = string.IsNullOrWhiteSpace(requestId)
            ? $"API-{DateTime.UtcNow.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture)}-{Guid.NewGuid().ToString("N")[..8]}"
            : requestId.Trim();

        ImportPrijemDto result = await sender.Send(new PrijmoutImportCommand(source, batchId, items), ct);
        return Accepted(result);
    }

    /// <summary>Reads JSON numbers into string properties (patientId may be sent as a number).</summary>
    private sealed class LenientStringConverter : JsonConverter<string>
    {
        public override string? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
            reader.TokenType switch
            {
                JsonTokenType.String => reader.GetString(),
                JsonTokenType.Number => reader.TryGetInt64(out long integer)
                    ? integer.ToString(CultureInfo.InvariantCulture)
                    : reader.GetDouble().ToString(CultureInfo.InvariantCulture),
                JsonTokenType.Null => null,
                _ => throw new JsonException($"Neočekávaná hodnota {reader.TokenType}"),
            };

        public override void Write(Utf8JsonWriter writer, string value, JsonSerializerOptions options) => writer.WriteStringValue(value);
    }
}

/// <summary>One activity of a treatment machine as sent by the external system.</summary>
/// <param name="AppointmentDateTime">The scheduled time of the appointment.</param>
/// <param name="ActivityName">The name of the activity.</param>
/// <param name="DimPatientID">The identifier of the patient in the external system; 0 is stored when it is missing.</param>
/// <param name="MachineId">The identifier of the treatment machine, for example "LU1".</param>
public record LuAktivitaPayload(DateTime AppointmentDateTime, string? ActivityName, int? DimPatientID, string? MachineId);
