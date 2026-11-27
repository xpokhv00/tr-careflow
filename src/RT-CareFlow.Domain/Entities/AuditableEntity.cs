namespace RT_CareFlow.Domain.Entities;

public abstract class AuditableEntity
{
    public string VytvorenoKym { get; private set; } = default!;
    public DateTime VytvorenoDatumCas { get; private set; }
    public string? ZmenenoKym { get; private set; }
    public DateTime? ZmenenoDatumCas { get; private set; }

    public void SetCreated(string kym)
    {
        VytvorenoKym = kym;
        VytvorenoDatumCas = DateTime.UtcNow;
    }

    public void SetModified(string kym)
    {
        ZmenenoKym = kym;
        ZmenenoDatumCas = DateTime.UtcNow;
    }
}
