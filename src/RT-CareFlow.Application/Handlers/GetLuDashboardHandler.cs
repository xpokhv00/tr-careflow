using System.Globalization;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>
/// Builds the dashboard of the treatment machines from the appointments of the feed.
/// Only appointments with a known activity, a known status and a machine named in the accelerator
/// codebook are counted; days are calendar days in the Europe/Prague time zone.
/// </summary>
public sealed class GetLuDashboardHandler : IRequestHandler<GetLuDashboardQuery, LuDashboardDto>
{
    private const int DaysBeforeAndAfter = 2;
    private const string ScheduledTimeFormat = "HH:mm";

    private static readonly TimeZoneInfo s_prague = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");
    private static readonly string[] s_defaultMachines = ["LU1", "LU2", "LU3", "LU4", "LU5"];

    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="GetLuDashboardHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    public GetLuDashboardHandler(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>
    /// Loads the appointments of the selected day and of the two days on either side, and counts the
    /// patients. A patient is counted once per group, whatever the number of the patient's appointments.
    /// </summary>
    /// <param name="request">The query with the selected day.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>
    /// The dashboard. The machines LU1 to LU5 are always present, also without any appointment; other
    /// named machines follow when they have an appointment in the five days.
    /// </returns>
    public async Task<LuDashboardDto> Handle(GetLuDashboardQuery request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        DateOnly selected = request.Date;
        DateOnly[] dates = Enumerable.Range(-DaysBeforeAndAfter, (2 * DaysBeforeAndAfter) + 1).Select(selected.AddDays).ToArray();
        DateTime firstUtc = StartOfDayUtc(dates[0]);
        DateTime endUtc = StartOfDayUtc(dates[^1].AddDays(1));

        // The lambdas below are translated to SQL, so they have to stay free of StringComparison overloads.
        List<Appointment> rows = await _db.LuAktivity.AsNoTracking()
            .Where(row => row.IsAriaFeedAppointment && row.AppointmentDateTime >= firstUtc && row.AppointmentDateTime < endUtc)
            .Select(row => new Appointment(
                row.AppointmentDateTime,
                row.ActivityName,
                row.DimPatientID,
                row.AppointmentStatus,
                _db.Urychlovace
                    .Where(machine => machine.ExternalID == row.MachineId && machine.Name.Trim() != "")
                    .OrderBy(machine => machine.UrychlovacID)
                    .Select(machine => machine.Name.Trim())
                    .FirstOrDefault()))
            .ToListAsync(cancellationToken);

        ILookup<DateOnly, Appointment> byDate = rows
            .Where(row => row.PatientId > 0
                && LuActivityCatalog.IsActivity(row.Activity)
                && LuActivityCatalog.IsStatus(row.Status)
                && !string.IsNullOrEmpty(row.MachineName))
            .ToLookup(row => DateOnly.FromDateTime(ToPrague(row.UtcTime)));

        Appointment[] selectedDay = byDate[selected].ToArray();
        var kpis = new LuDashboardKpisDto(
            CountPatients(selectedDay, LuActivityCatalog.IsTreatment),
            CountPatients(selectedDay, LuActivityCatalog.IsNewSetup),
            CountPatients(selectedDay, LuActivityCatalog.IsPediatric),
            CountPatients(selectedDay, LuActivityCatalog.IsStereotactic),
            CountPatients(selectedDay, activity => string.Equals(activity, LuActivityCatalog.PatientOnBreak, StringComparison.Ordinal)));

        ILookup<(DateOnly Date, string Machine), Appointment> treatmentsByDayAndMachine = byDate
            .SelectMany(day => day
                .Where(row => LuActivityCatalog.IsTreatment(row.Activity))
                .Select(row => (Date: day.Key, Row: row)))
            .ToLookup(item => (item.Date, item.Row.MachineName!.ToUpperInvariant()), item => item.Row);

        IEnumerable<string> machineNames = s_defaultMachines
            .Concat(byDate
                .SelectMany(day => day)
                .Select(row => row.MachineName!)
                .OrderBy(name => name, StringComparer.OrdinalIgnoreCase))
            .Distinct(StringComparer.OrdinalIgnoreCase);

        LuDashboardMachineDto[] machines = machineNames
            .Select(machineName =>
            {
                string machineKey = machineName.ToUpperInvariant();
                IGrouping<int, Appointment>[] patients = treatmentsByDayAndMachine[(selected, machineKey)]
                    .GroupBy(row => row.PatientId)
                    .ToArray();

                // A patient is finished on the machine only when every treatment appointment of the day is completed.
                int completed = patients.Count(patient =>
                    patient.All(row => string.Equals(row.Status, LuActivityCatalog.Completed, StringComparison.Ordinal)));
                LuDashboardDayDto[] days = dates
                    .Select(date => ToMachineDay(date, treatmentsByDayAndMachine[(date, machineKey)]))
                    .ToArray();
                return new LuDashboardMachineDto(machineName, completed, patients.Length - completed, days);
            })
            .ToArray();

        return new LuDashboardDto(selected, dates, kpis, machines);
    }

    private static LuDashboardDayDto ToMachineDay(DateOnly date, IEnumerable<Appointment> treatments)
    {
        Appointment[] rows = treatments.ToArray();
        if (rows.Length == 0)
        {
            return new LuDashboardDayDto(date, 0, null, null);
        }

        return new LuDashboardDayDto(
            date,
            rows.Select(row => row.PatientId).Distinct().Count(),
            FormatScheduledTime(rows.Min(row => row.UtcTime)),
            FormatScheduledTime(rows.Max(row => row.UtcTime)));
    }

    private static int CountPatients(IEnumerable<Appointment> appointments, Func<string?, bool> includes) =>
        appointments.Where(row => includes(row.Activity)).Select(row => row.PatientId).Distinct().Count();

    private static DateTime StartOfDayUtc(DateOnly date) =>
        TimeZoneInfo.ConvertTimeToUtc(date.ToDateTime(TimeOnly.MinValue), s_prague);

    private static DateTime ToPrague(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(utc, s_prague);

    private static string FormatScheduledTime(DateTime utc) =>
        ToPrague(utc).ToString(ScheduledTimeFormat, CultureInfo.InvariantCulture);

    private sealed record Appointment(DateTime UtcTime, string? Activity, int PatientId, string? Status, string? MachineName);
}
