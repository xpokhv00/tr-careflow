using System.Globalization;
using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public sealed class GetLuDashboardHandler(IAppDbContext db) : IRequestHandler<GetLuDashboardQuery, LuDashboardDto>
{
    private static readonly TimeZoneInfo Prague = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");
    private static readonly string[] DefaultMachines = ["LU1", "LU2", "LU3", "LU4", "LU5"];

    public async Task<LuDashboardDto> Handle(GetLuDashboardQuery request, CancellationToken cancellationToken)
    {
        var selected = request.Date;
        var dates = Enumerable.Range(-2, 5).Select(selected.AddDays).ToArray();
        var firstUtc = StartOfDayUtc(dates[0]);
        var endUtc = StartOfDayUtc(dates[^1].AddDays(1));
        var rows = await db.LuAktivity.AsNoTracking()
            .Where(row => row.IsAriaFeedAppointment &&
                row.AppointmentDateTime >= firstUtc && row.AppointmentDateTime < endUtc)
            .Select(row => new Appointment(row.AppointmentDateTime, row.ActivityName,
                row.DimPatientID, row.AppointmentStatus, db.Urychlovace
                    .Where(machine => machine.ExternalID == row.MachineId && machine.Name.Trim() != "")
                    .OrderBy(machine => machine.UrychlovacID)
                    .Select(machine => machine.Name.Trim())
                    .FirstOrDefault()))
            .ToListAsync(cancellationToken);

        var byDate = rows
            .Where(row => row.PatientId > 0 && LuActivityCatalog.IsActivity(row.Activity) &&
                LuActivityCatalog.IsStatus(row.Status) && !string.IsNullOrEmpty(row.MachineName))
            .ToLookup(row => DateOnly.FromDateTime(ToPrague(row.UtcTime)));
        var today = byDate[selected].ToArray();
        var kpis = new LuDashboardKpisDto(
            Count(today, LuActivityCatalog.IsTreatment),
            Count(today, LuActivityCatalog.IsNewSetup),
            Count(today, LuActivityCatalog.IsPediatric),
            Count(today, LuActivityCatalog.IsStereotactic),
            Count(today, activity => activity == LuActivityCatalog.PatientOnBreak));

        var treatmentByDayAndMachine = byDate
            .SelectMany(day => day.Where(row => LuActivityCatalog.IsTreatment(row.Activity))
                .Select(row => (Date: day.Key, Row: row)))
            .ToLookup(item => (item.Date, item.Row.MachineName!.ToUpperInvariant()), item => item.Row);

        var machineNames = DefaultMachines.Concat(byDate.SelectMany(day => day)
            .Select(row => row.MachineName!)
            .OrderBy(name => name, StringComparer.OrdinalIgnoreCase))
            .Distinct(StringComparer.OrdinalIgnoreCase);
        var machines = machineNames.Select(machineName =>
        {
            var key = machineName.ToUpperInvariant();
            var patients = treatmentByDayAndMachine[(selected, key)].GroupBy(row => row.PatientId).ToArray();
            var completed = patients.Count(patient => patient.All(row => row.Status == LuActivityCatalog.Completed));
            var days = dates.Select(date => GetMachineDay(date, treatmentByDayAndMachine[(date, key)])).ToArray();
            return new LuDashboardMachineDto(machineName, completed, patients.Length - completed, days);
        }).ToArray();

        return new LuDashboardDto(selected, dates, kpis, machines);
    }

    private static LuDashboardDayDto GetMachineDay(DateOnly date, IEnumerable<Appointment> appointments)
    {
        var rows = appointments.ToArray();
        if (rows.Length == 0)
            return new LuDashboardDayDto(date, 0, null, null);

        return new LuDashboardDayDto(date, rows.Select(row => row.PatientId).Distinct().Count(),
            FormatScheduledTime(rows.Min(row => row.UtcTime)),
            FormatScheduledTime(rows.Max(row => row.UtcTime)));
    }

    private static int Count(IEnumerable<Appointment> appointments, Func<string?, bool> includes) =>
        appointments.Where(row => includes(row.Activity)).Select(row => row.PatientId).Distinct().Count();

    private static DateTime StartOfDayUtc(DateOnly date) =>
        TimeZoneInfo.ConvertTimeToUtc(date.ToDateTime(TimeOnly.MinValue), Prague);

    private static DateTime ToPrague(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(utc, Prague);

    private static string FormatScheduledTime(DateTime utc) =>
        ToPrague(utc).ToString("HH:mm", CultureInfo.InvariantCulture);

    private sealed record Appointment(DateTime UtcTime, string? Activity, int PatientId, string? Status, string? MachineName);
}
