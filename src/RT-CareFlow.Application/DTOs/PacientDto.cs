namespace RT_CareFlow.Application.DTOs;

/// <summary>A patient as shown in lists, without the birth number.</summary>
/// <param name="PacientID">The identifier of the patient.</param>
/// <param name="LastName">The surname.</param>
/// <param name="FirstName">The first name.</param>
/// <param name="FullName">The surname followed by the first name.</param>
/// <param name="VytvorenoKym">Who created the patient.</param>
/// <param name="VytvorenoDatumCas">The UTC timestamp of the creation.</param>
/// <param name="ZmenenoKym">Who last changed the patient.</param>
/// <param name="ZmenenoDatumCas">The UTC timestamp of the last change.</param>
public record PacientDto(
    int PacientID,
    string LastName,
    string FirstName,
    string FullName,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas);

/// <summary>A patient with the birth number and the series that are not deleted.</summary>
/// <param name="PacientID">The identifier of the patient.</param>
/// <param name="RodneCislo">The national birth number, 10 digits.</param>
/// <param name="LastName">The surname.</param>
/// <param name="FirstName">The first name.</param>
/// <param name="FullName">The surname followed by the first name.</param>
/// <param name="VytvorenoKym">Who created the patient.</param>
/// <param name="VytvorenoDatumCas">The UTC timestamp of the creation.</param>
/// <param name="ZmenenoKym">Who last changed the patient.</param>
/// <param name="ZmenenoDatumCas">The UTC timestamp of the last change.</param>
/// <param name="Serie">The series of the patient that are not deleted.</param>
public record PacientDetailDto(
    int PacientID,
    string RodneCislo,
    string LastName,
    string FirstName,
    string FullName,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas,
    IReadOnlyList<SerieListItemDto> Serie);
