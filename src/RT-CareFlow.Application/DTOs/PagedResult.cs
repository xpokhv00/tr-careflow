namespace RT_CareFlow.Application.DTOs;

/// <summary>One page of a longer list together with the size of the whole list.</summary>
/// <typeparam name="T">The type of the listed items.</typeparam>
/// <param name="Items">The items of the requested page.</param>
/// <param name="TotalCount">The number of items in the whole list, across all pages.</param>
/// <param name="Page">The page number, starting at 1.</param>
/// <param name="PageSize">The requested number of items on a page.</param>
/// <example>
/// <code>
/// PagedResult&lt;PacientDto&gt; page = await sender.Send(new GetPacientListQuery(Page: 2, PageSize: 25), cancellationToken);
/// int pageCount = (int)Math.Ceiling(page.TotalCount / (double)page.PageSize);
/// </code>
/// </example>
public record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize);
