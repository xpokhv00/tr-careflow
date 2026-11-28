using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Common;

/// <summary>
/// Audit columns (VytvorenoKym, ZmenenoKym, ZpracovalKym) store the login identity of the user —
/// their ExternalID or, when they have none, their UzivatelID (e.g. "1003"). This turns those
/// values into readable names for display. Unknown values (e.g. "SYSTEM") are returned unchanged.
/// </summary>
public static class UzivatelNames
{
    public static async Task<Func<string?, string?>> ResolverAsync(
        IAppDbContext db, IEnumerable<string?> keys, CancellationToken ct)
    {
        var ks = keys.Where(k => !string.IsNullOrWhiteSpace(k)).Select(k => k!).Distinct().ToList();
        if (ks.Count == 0) return k => k;

        var ids = ks.Select(k => int.TryParse(k, out var i) ? i : (int?)null)
            .Where(i => i.HasValue).Select(i => i!.Value).ToList();

        var users = await db.Uzivatele.AsNoTracking()
            .Where(u => ids.Contains(u.UzivatelID) || (u.ExternalID != null && ks.Contains(u.ExternalID)))
            .Select(u => new { u.UzivatelID, u.ExternalID, u.LastName, u.FirstName })
            .ToListAsync(ct);

        var map = new Dictionary<string, string>();
        foreach (var k in ks)
        {
            // Same order as the login token: ExternalID first, then UzivatelID.
            var u = users.FirstOrDefault(x => x.ExternalID == k)
                 ?? users.FirstOrDefault(x => x.UzivatelID.ToString() == k);
            if (u is not null) map[k] = $"{u.LastName} {u.FirstName}";
        }

        return k => k is not null && map.TryGetValue(k, out var name) ? name : k;
    }
}
