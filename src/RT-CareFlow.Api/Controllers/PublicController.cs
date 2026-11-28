using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("public/v1")]
[ApiExplorerSettings(GroupName = "public")]
public class PublicController : ControllerBase
{
    private readonly AppDbContext _db;
    public PublicController(AppDbContext db) => _db = db;

    /// <summary>Returns a list of active serie records (paginated).</summary>
    [HttpGet("serie")]
    public async Task<ActionResult<PagedResult<SerieListItemDto>>> GetSerie(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        [FromQuery] int? pacientId = null,
        CancellationToken ct = default)
    {
        var query = _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => !s.Odstraneno && !s.Archivovano);

        if (pacientId.HasValue) query = query.Where(s => s.PacientID == pacientId.Value);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(s => s.VytvorenoDatumCas)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);

        return Ok(new PagedResult<SerieListItemDto>(
            items.Select(SerieMapper.ToListItem).ToList(), total, page, pageSize));
    }

    /// <summary>Looks up a patient by RodneCislo and returns their active serie list.</summary>
    [HttpGet("pacienti/{rodneCislo}")]
    public async Task<IActionResult> GetPacientByCislo(string rodneCislo, CancellationToken ct)
    {
        var pacient = await _db.Pacienti
            .Include(p => p.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.StazeniUzivatel)
            .Include(p => p.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.KonturaceUzivatel)
            .Include(p => p.Serie.Where(s => !s.Odstraneno))
                .ThenInclude(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(p => p.RodneCislo == rodneCislo, ct);

        if (pacient is null) return NotFound();

        return Ok(new
        {
            pacient.PacientID,
            pacient.RodneCislo,
            pacient.LastName,
            pacient.FirstName,
            pacient.FullName,
            Serie = pacient.Serie.Select(SerieMapper.ToListItem).ToList()
        });
    }

    /// <summary>Inbound webhook: receives LU activity data from AriaWebAPI.</summary>
    [HttpPost("lu-aktivity")]
    public async Task<IActionResult> PostLuAktivity(
        [FromBody] LuAppointmentPayload?[] payload,
        [FromServices] ILuAppointmentBatchWriter writer,
        CancellationToken ct)
    {
        if (payload is null || payload.Length == 0)
            return BadRequest("Empty payload");

        if (payload.All(item => item is { UsesNewContract: false, AppointmentDateTime: not null }))
            return await PostLegacyLuAktivity(payload, ct);

        var (updates, errors) = LuAppointmentBatchValidator.Validate(payload);
        if (errors.Count != 0)
            return ValidationProblem(new ValidationProblemDetails(errors));

        await writer.UpsertAsync(updates, ct);
        return Accepted(new { count = payload.Length });
    }

    private async Task<IActionResult> PostLegacyLuAktivity(LuAppointmentPayload?[] payload, CancellationToken ct)
    {
        var activities = new List<RT_CareFlow.Domain.Entities.LuAktivita>(payload.Length);
        foreach (var row in payload)
        {
            var item = row!;
            if (!DateTime.TryParse(item.AppointmentDateTime, CultureInfo.InvariantCulture,
                    DateTimeStyles.RoundtripKind, out var timestamp))
                return BadRequest("Invalid appointment timestamp");

            activities.Add(new RT_CareFlow.Domain.Entities.LuAktivita
            {
                AppointmentDateTime = timestamp,
                ActivityName = item.ActivityName!,
                DimPatientID = item.DimPatientID.GetValueOrDefault(),
                MachineId = item.MachineId!
            });
        }

        _db.LuAktivity.AddRange(activities);
        await _db.SaveChangesAsync(ct);
        return Accepted(new { count = payload.Length });
    }

    /// <summary>
    /// Receives patients (with their serie / course) from an external system.
    /// Body is one object or an array of objects:
    /// { "patientId", "lastName", "firstName", "courseId", "ctSimDate" }.
    /// Records are only stored for operator review — nothing is created until confirmed
    /// via POST /api/v1/importy/zpracovat. Re-sending the same data does not create duplicates.
    /// Optional header X-Request-Id identifies the batch/request in the import log.
    /// </summary>
    [HttpPost("import/pacienti")]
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
                JsonValueKind.Array => body.Deserialize<List<ImportPacientItem>>(JsonOptions),
                JsonValueKind.Object => [body.Deserialize<ImportPacientItem>(JsonOptions)!],
                _ => null
            };
        }
        catch (JsonException ex)
        {
            return BadRequest(new { error = $"Neplatný formát dat: {ex.Message}" });
        }

        if (items is null || items.Count == 0)
            return BadRequest(new { error = "Očekáván objekt pacienta nebo neprázdné pole pacientů" });

        var zdroj = HttpContext.Items[ApiKeyMiddleware.ApiKeyNameItem] as string ?? "API";
        var davkaId = string.IsNullOrWhiteSpace(requestId)
            ? $"API-{DateTime.UtcNow:yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..8]}"
            : requestId.Trim();

        var result = await sender.Send(new PrijmoutImportCommand(zdroj, davkaId, items), ct);
        return Accepted(result);
    }

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        // Accept numbers too, e.g. "patientId": 8611156316
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
        Converters = { new LenientStringConverter() }
    };

    /// <summary>Reads JSON numbers into string properties (patientId may be sent as a number).</summary>
    private sealed class LenientStringConverter : JsonConverter<string>
    {
        public override string? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
            reader.TokenType switch
            {
                JsonTokenType.String => reader.GetString(),
                JsonTokenType.Number => reader.TryGetInt64(out var l) ? l.ToString() : reader.GetDouble().ToString(System.Globalization.CultureInfo.InvariantCulture),
                JsonTokenType.Null => null,
                _ => throw new JsonException($"Neočekávaná hodnota {reader.TokenType}")
            };

        public override void Write(Utf8JsonWriter writer, string value, JsonSerializerOptions options) => writer.WriteStringValue(value);
    }
}
