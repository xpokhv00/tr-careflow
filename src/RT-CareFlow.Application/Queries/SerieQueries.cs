using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>
/// Returns one page of series for the work list. All given filters have to match.
/// </summary>
/// <param name="Page">The page number, starting at 1.</param>
/// <param name="PageSize">The number of series on a page.</param>
/// <param name="Search">Text looked up in the name of the patient, the birth number and the name of the series.</param>
/// <param name="SortBy">The sort column: "pacient" sorts by the surname of the patient; any other value puts the newest series first.</param>
/// <param name="SortDesc">Whether <paramref name="SortBy"/> sorts in descending order.</param>
/// <param name="Archivovano">Only archived (or only not archived) series; <c>null</c> returns both.</param>
/// <param name="Odstraneno">Whether deleted series are returned instead of the existing ones; <c>null</c> means <c>false</c>.</param>
/// <param name="ZahajeniOd">The earliest treatment start date.</param>
/// <param name="ZahajeniDo">The latest treatment start date.</param>
/// <param name="PlanovaniUzivatelId">Only series planned by this physicist.</param>
/// <param name="StazeniUzivatelId">Only series downloaded by this physicist.</param>
/// <param name="PacientId">Only series of this patient.</param>
/// <param name="KPlanovani">Only series waiting for planning: the contours are drawn, or at least the contouring has a time, but no planning physicist is assigned.</param>
/// <param name="UrgentOvs">Only series whose planning deadline (<c>OVS</c>) falls on today or the next two days.</param>
/// <param name="KonturaceUzivatelId">Only series contoured by this doctor.</param>
/// <param name="CtSimOd">The earliest CT simulation date.</param>
/// <param name="CtSimDo">The latest CT simulation date.</param>
/// <param name="ZakresleniOd">The earliest date of drawing the contours; a series without that date is judged by the day of its contouring.</param>
/// <param name="ZakresleniDo">The latest date of drawing the contours; a series without that date is judged by the day of its contouring.</param>
/// <example>
/// <code>
/// PagedResult&lt;SerieListItemDto&gt; waitingForPlanning =
///     await sender.Send(new GetSerieListQuery(Page: 1, PageSize: 20, KPlanovani: true), cancellationToken);
/// </code>
/// </example>
public record GetSerieListQuery(
    int Page = 1,
    int PageSize = 25,
    string? Search = null,
    string? SortBy = null,
    bool SortDesc = false,
    bool? Archivovano = false,
    bool? Odstraneno = false,
    DateOnly? ZahajeniOd = null,
    DateOnly? ZahajeniDo = null,
    int? PlanovaniUzivatelId = null,
    int? StazeniUzivatelId = null,
    int? PacientId = null,
    bool KPlanovani = false,
    bool UrgentOvs = false,
    int? KonturaceUzivatelId = null,
    DateOnly? CtSimOd = null,
    DateOnly? CtSimDo = null,
    DateOnly? ZakresleniOd = null,
    DateOnly? ZakresleniDo = null) : IRequest<PagedResult<SerieListItemDto>>;

/// <summary>Returns one series with its workflow and active courses, or <c>null</c> when it does not exist.</summary>
/// <param name="SerieId">The identifier of the series.</param>
public record GetSerieDetailQuery(int SerieId) : IRequest<SerieDetailDto?>;
