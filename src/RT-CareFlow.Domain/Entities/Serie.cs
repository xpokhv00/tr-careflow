namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// A series: one treatment episode of a patient (for example "C1").
/// It carries the preparation workflow of the treatment: CT simulation, download of the data by a
/// physicist, contouring and drawing of the contours by a doctor, planning by a physicist and the
/// start of the treatment.
/// </summary>
public class Serie : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int SerieID { get; set; }

    /// <inheritdoc />
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the identifier of the patient the series belongs to.</summary>
    public int PacientID { get; set; }

    /// <summary>Gets or sets the name of the series, for example "C1".</summary>
    public string Name { get; set; } = default!;

    /// <summary>Gets or sets the date of the CT simulation (workflow step 1).</summary>
    public DateOnly? CtSimDatum { get; set; }

    /// <summary>Gets or sets the identifier of the physicist who downloaded the data (workflow step 2).</summary>
    public int? StazeniUzivatelID { get; set; }

    /// <summary>Gets or sets the time when the data were downloaded.</summary>
    public DateTime? StazenoDatumCas { get; set; }

    /// <summary>Gets or sets the identifier of the doctor who contours the series (workflow step 3).</summary>
    public int? KonturaceUzivatelID { get; set; }

    /// <summary>Gets or sets the time of the contouring.</summary>
    public DateTime? KonturaceDatumCas { get; set; }

    /// <summary>Gets or sets the date when the treatment starts.</summary>
    public DateOnly? ZahajeniDatum { get; set; }

    /// <summary>Gets or sets the identifier of the worker who recorded that the treatment started.</summary>
    public int? ZahajeniUzivatelID { get; set; }

    /// <summary>Gets or sets the time when the start of the treatment was recorded.</summary>
    public DateTime? ZahajeniDatumCas { get; set; }

    /// <summary>
    /// Gets or sets the date when the contours were drawn. Contouring and drawing are one workflow stage;
    /// see <see cref="EffectiveZakresleniDatum"/> for series that carry only the time of the contouring.
    /// </summary>
    public DateOnly? ZakresleniDatum { get; set; }

    /// <summary>Gets or sets the identifier of the physicist who plans the series (workflow step 5).</summary>
    public int? PlanovaniUzivatelID { get; set; }

    /// <summary>Gets or sets the time of the planning.</summary>
    public DateTime? PlanovaniDatumCas { get; set; }

    /// <summary>Gets or sets a value indicating whether the series is archived and hidden from the daily work list.</summary>
    public bool Archivovano { get; set; }

    /// <summary>
    /// Gets or sets a value indicating whether the series was deleted.
    /// A deleted series stays in the database and is only left out of lists and statistics.
    /// </summary>
    public bool Odstraneno { get; set; }

    /// <summary>Gets or sets a free-text note.</summary>
    public string? Note { get; set; }

    /// <summary>Gets or sets the patient the series belongs to.</summary>
    public Pacient Pacient { get; set; } = default!;

    /// <summary>Gets or sets the physicist who downloaded the data.</summary>
    public Uzivatel? StazeniUzivatel { get; set; }

    /// <summary>Gets or sets the doctor who contours the series.</summary>
    public Uzivatel? KonturaceUzivatel { get; set; }

    /// <summary>Gets or sets the physicist who plans the series.</summary>
    public Uzivatel? PlanovaniUzivatel { get; set; }

    /// <summary>Gets or sets the worker who recorded that the treatment started.</summary>
    public Uzivatel? ZahajeniUzivatel { get; set; }

    /// <summary>Gets or sets the courses of the series.</summary>
    public ICollection<Kurz> Kurzy { get; set; } = [];

    /// <summary>
    /// Gets the date of the drawing stage: the date when the contours were drawn, or, for a series that has
    /// only the older contouring record, the day of the contouring. It is <c>null</c> when neither is recorded.
    /// </summary>
    public DateOnly? EffectiveZakresleniDatum =>
        ZakresleniDatum ?? (KonturaceDatumCas is DateTime contouredAt ? DateOnly.FromDateTime(contouredAt) : null);

    /// <summary>
    /// Gets the deadline by which the plan has to be ready: the last working day (Monday to Friday)
    /// before the treatment start, or <c>null</c> when the start date is not known yet.
    /// Public holidays are not taken into account.
    /// </summary>
    public DateOnly? OVS => ZahajeniDatum.HasValue ? PreviousWorkingDay(ZahajeniDatum.Value) : null;

    private static DateOnly PreviousWorkingDay(DateOnly date)
    {
        DateOnly previous = date.AddDays(-1);
        while (previous.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
        {
            previous = previous.AddDays(-1);
        }

        return previous;
    }
}
