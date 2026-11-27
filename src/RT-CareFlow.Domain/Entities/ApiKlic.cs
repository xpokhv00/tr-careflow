namespace RT_CareFlow.Domain.Entities;

public class ApiKlic
{
    public int ApiKlicID { get; set; }
    public string Name { get; set; } = default!;
    public string KeyHash { get; set; } = default!;
    public bool Aktivni { get; set; } = true;
    public DateTime VytvorenoDatumCas { get; set; }
}
