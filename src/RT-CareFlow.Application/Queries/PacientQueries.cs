using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>Returns one page of patients, ordered by name.</summary>
/// <param name="Page">The page number, starting at 1.</param>
/// <param name="PageSize">The number of patients on a page.</param>
/// <param name="Search">Text looked up in the surname, the first name and the birth number.</param>
/// <param name="PacientId">Only this patient; when set, <paramref name="Search"/> is ignored.</param>
public record GetPacientListQuery(
    int Page = 1,
    int PageSize = 25,
    string? Search = null,
    int? PacientId = null) : IRequest<PagedResult<PacientDto>>;

/// <summary>Returns one patient with the series that are not deleted, or <c>null</c> when the patient does not exist.</summary>
/// <param name="PacientId">The identifier of the patient.</param>
public record GetPacientDetailQuery(int PacientId) : IRequest<PacientDetailDto?>;
