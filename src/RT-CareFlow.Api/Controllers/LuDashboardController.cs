using System.ComponentModel.DataAnnotations;
using System.Globalization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>The dashboard of the treatment machines LU1–LU5, built from the appointment feed.</summary>
[ApiController]
[Authorize]
[Route("api/v1/lu-dashboard")]
[ApiExplorerSettings(GroupName = "internal")]
public sealed class LuDashboardController : ControllerBase
{
    private const string DateFormat = "yyyy-MM-dd";
    private const string InvalidDateMessage = "Choose a valid calendar date in yyyy-MM-dd format.";

    // The dashboard shows two days on either side of the selected day; one more day on each side keeps
    // the UTC bounds of that range representable at the very ends of the calendar.
    private const int DaysAroundSelectedDay = 3;

    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="LuDashboardController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public LuDashboardController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>
    /// Returns the dashboard for one day: the numbers of patients of that day and, for every machine,
    /// the progress of the day and the load of the five days around it.
    /// </summary>
    /// <param name="date">The selected day as <c>yyyy-MM-dd</c>, a calendar day in the Europe/Prague time zone.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The dashboard; <c>400</c> when the date is missing or not a valid day in the given format.</returns>
    [HttpGet]
    public async Task<ActionResult<LuDashboardDto>> Get(
        [FromQuery, Required(ErrorMessage = InvalidDateMessage)] string? date,
        CancellationToken ct)
    {
        if (!DateOnly.TryParseExact(date, DateFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out DateOnly selected)
            || selected < DateOnly.MinValue.AddDays(DaysAroundSelectedDay)
            || selected > DateOnly.MaxValue.AddDays(-DaysAroundSelectedDay))
        {
            ModelState.AddModelError(nameof(date), InvalidDateMessage);
            return ValidationProblem();
        }

        return Ok(await _sender.Send(new GetLuDashboardQuery(selected), ct));
    }
}
