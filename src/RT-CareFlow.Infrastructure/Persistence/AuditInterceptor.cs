using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Persistence;

/// <summary>
/// Stamps created and modified entities with the current user and time.
/// An entity that already carries a stamp set by the caller (for example a migrated record that keeps
/// its original creation time) is left as it is.
/// </summary>
/// <example>
/// <code>
/// services.AddDbContext&lt;AppDbContext&gt;((provider, options) =>
///     options.AddInterceptors(provider.GetRequiredService&lt;AuditInterceptor&gt;()));
/// </code>
/// </example>
public class AuditInterceptor : SaveChangesInterceptor
{
    private readonly ICurrentUserService _currentUser;

    /// <summary>Initializes a new instance of the <see cref="AuditInterceptor"/> class.</summary>
    /// <param name="currentUser">Tells whose name is written to the audit stamps.</param>
    public AuditInterceptor(ICurrentUserService currentUser)
    {
        ArgumentNullException.ThrowIfNull(currentUser);
        _currentUser = currentUser;
    }

    /// <inheritdoc />
    public override InterceptionResult<int> SavingChanges(DbContextEventData data, InterceptionResult<int> result)
    {
        ApplyAudit(data.Context);
        return base.SavingChanges(data, result);
    }

    /// <inheritdoc />
    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData data, InterceptionResult<int> result, CancellationToken ct = default)
    {
        ApplyAudit(data.Context);
        return base.SavingChangesAsync(data, result, ct);
    }

    private void ApplyAudit(DbContext? context)
    {
        if (context is null)
        {
            return;
        }

        foreach (EntityEntry<AuditableEntity> entry in context.ChangeTracker.Entries<AuditableEntity>())
        {
            if (entry.State == EntityState.Added && !entry.Entity.HasCreationStamp)
            {
                entry.Entity.SetCreated(_currentUser.UserName);
            }

            if (entry.State == EntityState.Modified && !entry.Property(e => e.ZmenenoDatumCas).IsModified)
            {
                entry.Entity.SetModified(_currentUser.UserName);
            }
        }
    }
}
