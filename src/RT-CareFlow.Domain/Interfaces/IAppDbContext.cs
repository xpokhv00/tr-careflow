using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Domain.Interfaces;

public interface IAppDbContext
{
    DbSet<Pacient> Pacienti { get; }
    DbSet<Serie> Serie { get; }
    DbSet<Kurz> Kurzy { get; }
    DbSet<Uzivatel> Uzivatele { get; }
    DbSet<Lokalita> Lokality { get; }
    DbSet<Technika> Techniky { get; }
    DbSet<Urychlovac> Urychlovace { get; }
    DbSet<OutboxZaznam> OutboxZaznamy { get; }
    DbSet<LuAktivita> LuAktivity { get; }
    DbSet<ApiKlic> ApiKlice { get; }
    DbSet<ImportZaznam> ImportZaznamy { get; }
    DbSet<ImportDavka> ImportDavky { get; }
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}
