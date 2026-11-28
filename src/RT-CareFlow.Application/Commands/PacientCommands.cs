using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>Registers a new patient.</summary>
/// <param name="RodneCislo">The national birth number: 10 digits without the slash.</param>
/// <param name="LastName">The surname.</param>
/// <param name="FirstName">The first name.</param>
/// <example>
/// <code>
/// PacientDto patient = await sender.Send(new CreatePacientCommand("9001011234", "Novák", "Jan"), cancellationToken);
/// </code>
/// </example>
public record CreatePacientCommand(
    string RodneCislo,
    string LastName,
    string FirstName) : IRequest<PacientDto>;

/// <summary>Corrects the name of a patient. The birth number cannot be changed.</summary>
/// <param name="PacientId">The identifier of the patient.</param>
/// <param name="LastName">The new surname.</param>
/// <param name="FirstName">The new first name.</param>
public record UpdatePacientCommand(
    int PacientId,
    string LastName,
    string FirstName) : IRequest<PacientDto>;

/// <summary>
/// Deletes a patient from the daily work: every series of the patient is marked as deleted.
/// The patient record itself is kept.
/// </summary>
/// <param name="PacientId">The identifier of the patient.</param>
public record DeletePacientCommand(int PacientId) : IRequest;
