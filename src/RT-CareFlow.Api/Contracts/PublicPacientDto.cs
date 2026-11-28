using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Api.Contracts;

/// <summary>A patient with the series that are not deleted, as offered to external systems.</summary>
/// <param name="PacientID">Identifier of the patient.</param>
/// <param name="RodneCislo">National birth number of the patient.</param>
/// <param name="LastName">Surname.</param>
/// <param name="FirstName">First name.</param>
/// <param name="FullName">Surname followed by the first name.</param>
/// <param name="Serie">The patient's series.</param>
public sealed record PublicPacientDto(
    int PacientID,
    string RodneCislo,
    string LastName,
    string FirstName,
    string FullName,
    IReadOnlyList<SerieListItemDto> Serie);

/// <summary>Confirmation that a batch of machine activities was stored.</summary>
/// <param name="Count">Number of stored activities.</param>
public sealed record LuAktivityAcceptedDto(int Count);
