using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.DTOs;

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
    DateTime? ZmenenoDatumCas,
    string? Email = null
);

public record UzivatelRefDto(int UzivatelID, string FullName, UzivatelRole Role);
