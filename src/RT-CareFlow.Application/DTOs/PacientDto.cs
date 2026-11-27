namespace RT_CareFlow.Application.DTOs;

public record PacientDto(
    int PacientID,
    string LastName,
    string FirstName,
    string FullName,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas
);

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
    IReadOnlyList<SerieListItemDto> Serie
);
