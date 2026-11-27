using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

public record CreatePacientCommand(
    string RodneCislo,
    string LastName,
    string FirstName
) : IRequest<PacientDto>;

public record UpdatePacientCommand(
    int PacientId,
    string LastName,
    string FirstName
) : IRequest<PacientDto>;

public record DeletePacientCommand(int PacientId) : IRequest;
