using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

internal static class SerieWorkflowPermissions
{
    public static void Demand(ICurrentUserService user, bool fyzikStagesChanged, bool zakresleniChanged)
    {
        if (fyzikStagesChanged && !user.IsInRole(UzivatelRole.Fyzik))
            throw new ForbiddenException("Stažení a plánování může měnit pouze fyzik.");

        if (zakresleniChanged && !user.IsInRole(UzivatelRole.Lekar))
            throw new ForbiddenException("Zakreslení může měnit pouze lékař.");
    }
}
