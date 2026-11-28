using MediatR;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Queries;

/// <summary>Returns the import rows (the operator's inbox and the processing history), newest first.</summary>
/// <param name="Stav">Only rows in this state (for example <c>Prijato</c> = waiting for confirmation); <c>null</c> returns all.</param>
/// <param name="Page">The page number, starting at 1.</param>
/// <param name="PageSize">The number of rows on a page; at most 500.</param>
/// <param name="ImportDavkaId">Only rows that arrived in this batch.</param>
public record GetImportListQuery(
    ImportStav? Stav,
    int Page = 1,
    int PageSize = 50,
    int? ImportDavkaId = null) : IRequest<PagedResult<ImportZaznamDto>>;

/// <summary>Returns the history of received batches (CSV files and API requests), newest first.</summary>
/// <param name="Page">The page number, starting at 1.</param>
/// <param name="PageSize">The number of batches on a page; at most 500.</param>
public record GetImportDavkyQuery(
    int Page = 1,
    int PageSize = 50) : IRequest<PagedResult<ImportDavkaDto>>;
