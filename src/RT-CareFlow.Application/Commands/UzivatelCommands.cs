using MediatR;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.Commands;

/// <summary>Administrator creates a user account (doctor, physicist or another administrator).</summary>
/// <param name="ExternalID">Login / external-system identifier; must be unique when given.</param>
public record CreateUzivatelCommand(
    string LastName,
    string FirstName,
    UzivatelRole Role,
    string? ExternalID,
    string? Email,
    bool Aktivni = true
) : IRequest<UzivatelDto>;

/// <summary>
/// Administrator edits a user account. Users are never deleted — they are deactivated, so the history of who did
/// which workflow step stays intact.
/// </summary>
public record UpdateUzivatelCommand(
    int UzivatelId,
    string LastName,
    string FirstName,
    UzivatelRole Role,
    string? ExternalID,
    string? Email,
    bool Aktivni
) : IRequest<UzivatelDto>
{
    /// <summary>The administrator doing the change (set by the API from the login token, never from the request).</summary>
    public int? ProvadiUzivatelId { get; init; }
}
