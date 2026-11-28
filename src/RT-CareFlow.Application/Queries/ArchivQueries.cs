using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>
/// All archived (not deleted) series with their courses, newest treatment start first. Read-only; filtering and
/// sorting are done by the client (the archive is small — tens to a few hundred series).
/// </summary>
public record GetArchivQuery : IRequest<IReadOnlyList<ArchivSerieDto>>;
