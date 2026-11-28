using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.DTOs;

/// <summary>A worker of the department (a doctor or a physicist).</summary>
/// <param name="UzivatelID">The identifier of the worker.</param>
/// <param name="ExternalID">The identifier of the worker in an external system.</param>
/// <param name="LastName">The surname.</param>
/// <param name="FirstName">The first name.</param>
/// <param name="FullName">The surname followed by the first name.</param>
/// <param name="Role">The profession of the worker.</param>
/// <param name="Aktivni">Whether the worker can be assigned to new work.</param>
/// <param name="VytvorenoKym">Who created the record.</param>
/// <param name="VytvorenoDatumCas">The UTC timestamp of the creation.</param>
/// <param name="ZmenenoKym">Who last changed the record.</param>
/// <param name="ZmenenoDatumCas">The UTC timestamp of the last change.</param>
public record UzivatelDto(
    int UzivatelID,
    string? ExternalID,
    string LastName,
    string FirstName,
    string FullName,
    UzivatelRole Role,
    bool Aktivni,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas);

/// <summary>A short reference to a worker, used where only the name and the profession are shown.</summary>
/// <param name="UzivatelID">The identifier of the worker.</param>
/// <param name="FullName">The surname followed by the first name.</param>
/// <param name="Role">The profession of the worker.</param>
public record UzivatelRefDto(int UzivatelID, string FullName, UzivatelRole Role);
