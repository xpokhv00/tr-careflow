using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Mapping;

public static class SerieMapper
{
    public static SerieListItemDto ToListItem(Serie s) => new(
        s.SerieID, s.PacientID, s.Pacient.RodneCislo, s.Pacient.FullName, s.Name,
        s.CtSimDatum, s.ZahajeniDatum, s.OVS, s.EffectiveZakresleniDatum,
        s.Archivovano, s.Odstraneno,
        WorkflowMapper.Map(s),
        s.VytvorenoKym, s.VytvorenoDatumCas, s.ZmenenoKym, s.ZmenenoDatumCas
    );

    public static SerieDetailDto ToDetail(Serie s) => new(
        s.SerieID, s.PacientID, s.Pacient.RodneCislo, s.Pacient.FullName, s.Name,
        s.CtSimDatum, s.ZahajeniDatum, s.OVS, s.EffectiveZakresleniDatum,
        s.Archivovano, s.Odstraneno, s.Note,
        WorkflowMapper.Map(s),
        s.Kurzy.Where(k => k.Aktivni).Select(KurzMapper.ToDto).ToList(),
        s.VytvorenoKym, s.VytvorenoDatumCas, s.ZmenenoKym, s.ZmenenoDatumCas
    );
}

public static class KurzMapper
{
    public static KurzDto ToDto(Kurz k) => new(
        k.KurzID, k.SerieID, k.Name,
        k.LokalitaID, k.Lokalita?.Name,
        k.TechnikaID, k.Technika?.Name,
        k.UrychlovacID, k.Urychlovac?.Name,
        k.Naplanovano, k.Overeno, k.Aktivni, k.Note,
        k.VytvorenoKym, k.VytvorenoDatumCas, k.ZmenenoKym, k.ZmenenoDatumCas,
        k.PocetFrakci
    );
}

public static class PacientMapper
{
    public static PacientDto ToDto(Pacient p) => new(
        p.PacientID, p.LastName, p.FirstName, p.FullName,
        p.VytvorenoKym, p.VytvorenoDatumCas, p.ZmenenoKym, p.ZmenenoDatumCas
    );
}

public static class UzivatelMapper
{
    public static UzivatelDto ToDto(Uzivatel u) => new(
        u.UzivatelID, u.ExternalID, u.LastName, u.FirstName, u.FullName, u.Role, u.Aktivni,
        u.VytvorenoKym, u.VytvorenoDatumCas, u.ZmenenoKym, u.ZmenenoDatumCas, u.Email
    );
}
