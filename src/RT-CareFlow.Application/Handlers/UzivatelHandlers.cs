using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;
using AppValidationException = RT_CareFlow.Application.Common.Exceptions.ValidationException;

namespace RT_CareFlow.Application.Handlers;

internal static class UzivatelRules
{
    public static string? Normalize(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    public static Exception Chyba(string pole, string zprava) =>
        new AppValidationException([new ValidationFailure(pole, zprava)]);

    /// <summary>The login identifier must be unique (case-insensitive), it identifies the user at login.</summary>
    public static async Task OveritJedinecneExternalIdAsync(IAppDbContext db, string? externalId, int? krome, CancellationToken ct)
    {
        if (externalId is null) return;
        var upper = externalId.ToUpperInvariant();
        var obsazeno = await db.Uzivatele.AnyAsync(
            u => u.ExternalID != null && u.ExternalID.ToUpper() == upper && (krome == null || u.UzivatelID != krome), ct);
        if (obsazeno) throw Chyba("ExternalID", $"Přihlašovací ID „{externalId}“ už používá jiný uživatel");
    }
}

public class CreateUzivatelHandler : IRequestHandler<CreateUzivatelCommand, UzivatelDto>
{
    private readonly IAppDbContext _db;
    public CreateUzivatelHandler(IAppDbContext db) => _db = db;

    public async Task<UzivatelDto> Handle(CreateUzivatelCommand cmd, CancellationToken ct)
    {
        var externalId = UzivatelRules.Normalize(cmd.ExternalID);
        await UzivatelRules.OveritJedinecneExternalIdAsync(_db, externalId, null, ct);

        var u = new Uzivatel
        {
            LastName = cmd.LastName.Trim(),
            FirstName = cmd.FirstName.Trim(),
            Role = cmd.Role,
            ExternalID = externalId,
            Email = UzivatelRules.Normalize(cmd.Email),
            Aktivni = cmd.Aktivni
        };
        _db.Uzivatele.Add(u);
        await _db.SaveChangesAsync(ct);
        return UzivatelMapper.ToDto(u);
    }
}

public class UpdateUzivatelHandler : IRequestHandler<UpdateUzivatelCommand, UzivatelDto>
{
    private readonly IAppDbContext _db;
    public UpdateUzivatelHandler(IAppDbContext db) => _db = db;

    public async Task<UzivatelDto> Handle(UpdateUzivatelCommand cmd, CancellationToken ct)
    {
        var u = await _db.Uzivatele.FirstOrDefaultAsync(x => x.UzivatelID == cmd.UzivatelId, ct)
            ?? throw new KeyNotFoundException($"Uživatel {cmd.UzivatelId} neexistuje");

        // An administrator must not lock themselves out.
        if (cmd.ProvadiUzivatelId == u.UzivatelID)
        {
            if (!cmd.Aktivni) throw UzivatelRules.Chyba("Aktivni", "Nemůžete deaktivovat sami sebe");
            if (cmd.Role != UzivatelRole.Admin) throw UzivatelRules.Chyba("Role", "Nemůžete si sami odebrat roli administrátora");
        }

        // There must always be at least one active administrator.
        var prestavaBytAdminem = u.Role == UzivatelRole.Admin && u.Aktivni && (cmd.Role != UzivatelRole.Admin || !cmd.Aktivni);
        if (prestavaBytAdminem &&
            !await _db.Uzivatele.AnyAsync(x => x.UzivatelID != u.UzivatelID && x.Role == UzivatelRole.Admin && x.Aktivni, ct))
            throw UzivatelRules.Chyba("Role", "V systému musí zůstat alespoň jeden aktivní administrátor");

        var externalId = UzivatelRules.Normalize(cmd.ExternalID);
        await UzivatelRules.OveritJedinecneExternalIdAsync(_db, externalId, u.UzivatelID, ct);

        u.LastName = cmd.LastName.Trim();
        u.FirstName = cmd.FirstName.Trim();
        u.Role = cmd.Role;
        u.ExternalID = externalId;
        u.Email = UzivatelRules.Normalize(cmd.Email);
        u.Aktivni = cmd.Aktivni;
        await _db.SaveChangesAsync(ct);
        return UzivatelMapper.ToDto(u);
    }
}
