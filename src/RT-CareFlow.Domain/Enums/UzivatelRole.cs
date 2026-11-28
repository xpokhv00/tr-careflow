namespace RT_CareFlow.Domain.Enums;

/// <summary>Profession of a worker (<see cref="Entities.Uzivatel"/>). It is stored in the database by name.</summary>
public enum UzivatelRole
{
    /// <summary>A doctor, who contours the series.</summary>
    Lekar,

    /// <summary>A physicist, who downloads the data and plans the series.</summary>
    Fyzik,
}
