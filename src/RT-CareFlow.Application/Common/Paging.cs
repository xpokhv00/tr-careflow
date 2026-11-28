namespace RT_CareFlow.Application.Common;

/// <summary>Keeps the paging values of list requests within sensible bounds.</summary>
public static class Paging
{
    /// <summary>The largest page a client can ask for.</summary>
    public const int MaxPageSize = 500;

    /// <summary>
    /// Replaces values that cannot be served: a page below one becomes the first page and the page size is
    /// limited to the range from one to <see cref="MaxPageSize"/>.
    /// </summary>
    /// <param name="page">The requested page, counted from one.</param>
    /// <param name="pageSize">The requested number of items per page.</param>
    /// <returns>The page and the page size to use.</returns>
    public static (int Page, int PageSize) Normalize(int page, int pageSize) =>
        (Math.Max(1, page), Math.Clamp(pageSize, 1, MaxPageSize));
}
