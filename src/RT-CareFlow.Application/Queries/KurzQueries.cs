using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>Returns the courses of a series.</summary>
/// <param name="SerieId">The identifier of the series.</param>
/// <param name="Archived">When <c>true</c>, the deleted courses are returned instead of the active ones.</param>
public record GetKurzListQuery(int SerieId, bool Archived = false) : IRequest<IReadOnlyList<KurzDto>>;

/// <summary>Returns one course, or <c>null</c> when it does not exist.</summary>
/// <param name="KurzId">The identifier of the course.</param>
public record GetKurzDetailQuery(int KurzId) : IRequest<KurzDto?>;
