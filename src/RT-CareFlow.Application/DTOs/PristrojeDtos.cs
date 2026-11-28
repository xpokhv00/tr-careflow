namespace RT_CareFlow.Application.DTOs;

/// <summary>Patients on one machine on one working day.</summary>
public record PristrojDenDto(
    DateOnly Datum,
    /// <summary>Expected patients: max(booked in ARIA, usual daily average) + RT-CareFlow courses starting by then.</summary>
    int Pacientu,
    /// <summary>Patients already booked in the ARIA schedule (patients in treatment). Far ahead this is low,
    /// because new patients are not planned yet.</summary>
    int Rezervovano,
    /// <summary>true = the expected value comes from the average, not from the bookings.</summary>
    bool Odhad);

/// <summary>When a new course can start on one linac (LU1–LU5), and why it is (not) suitable.</summary>
public record PristrojVytizeniDto(
    int? UrychlovacID,
    string Nazev,
    string MachineId,
    bool Vhodny,
    bool Doporuceno,
    /// <summary>Why it is (not) suitable / recommended, in Czech.</summary>
    string Duvod,
    /// <summary>
    /// Earliest working day from which the machine has a free place on every day of the whole course
    /// (null = not found in the search horizon, or no data).
    /// </summary>
    DateOnly? NejblizsiStart,
    /// <summary>Working days of waiting from the requested date to <see cref="NejblizsiStart"/>.</summary>
    int? CekaniPracDni,
    /// <summary>Fewest free places on any day of the course when starting at <see cref="NejblizsiStart"/>.</summary>
    int? VolnaMistaMin,
    /// <summary>Average load during that course as % of capacity.</summary>
    int? VytizeniProcent,
    /// <summary>Most patients this machine treated in one day in the past — used as its practical capacity.</summary>
    int? Kapacita,
    /// <summary>Average treated patients per day over recent past days.</summary>
    double? HistorickyPrumer,
    /// <summary>Special treatments the machine is used for in the data, e.g. "Stereotaxe", "Děti", "TBI".</summary>
    IReadOnlyList<string> Schopnosti,
    /// <summary>Distinct patients per treatment group over recent past days (for the statistics view).</summary>
    IReadOnlyDictionary<string, int> SkladbaPacientu,
    /// <summary>Courses assigned to this machine in RT-CareFlow that start in the horizon (not yet in ARIA).</summary>
    int PlanovaneStarty,
    /// <summary>Daily load from the requested date (same days for all machines, for the chart).</summary>
    IReadOnlyList<PristrojDenDto> Dny);

public record PristrojeDoporuceniDto(
    /// <summary>Requested earliest start (first working day on/after the given date).</summary>
    DateOnly Od,
    /// <summary>Course length in daily fractions used for the search.</summary>
    int PocetFrakci,
    /// <summary>Where <see cref="PocetFrakci"/> comes from, e.g. "typicky pro stereotaxi podle dat ARIA (medián 153 kurzů)".</summary>
    string PocetFrakciZdroj,
    /// <summary>What the patient needs, e.g. "Stereotaxe (SBRT)", "Dětský pacient (12 let)".</summary>
    IReadOnlyList<string> Pozadavky,
    /// <summary>Notice when no linac fits (e.g. brachytherapy), all are full, or data is missing.</summary>
    string? Upozorneni,
    /// <summary>Last day that has ARIA schedule data.</summary>
    DateOnly? DataDo,
    IReadOnlyList<PristrojVytizeniDto> Pristroje);
