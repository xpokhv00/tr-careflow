using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.DTOs;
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
    public async Task<IActionResult> PostLuAktivity([FromBody] LuAktivitaPayload[] payload, CancellationToken ct)
    {
        if (payload is null || payload.Length == 0)
            return BadRequest("Empty payload");

        foreach (var item in payload)
        {
            var entity = new RT_CareFlow.Domain.Entities.LuAktivita
            {
                AppointmentDateTime = item.AppointmentDateTime,
                ActivityName = item.ActivityName,
                DimPatientID = item.DimPatientID.GetValueOrDefault(),
                MachineId = item.MachineId
            };
            _db.LuAktivity.Add(entity);
        }

        await _db.SaveChangesAsync(ct);
        return Accepted(new { count = payload.Length });
    }
}

public record LuAktivitaPayload(DateTime AppointmentDateTime, string? ActivityName, int? DimPatientID, string? MachineId);
