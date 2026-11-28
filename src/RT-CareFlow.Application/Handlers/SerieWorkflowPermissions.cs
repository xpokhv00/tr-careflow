using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>
/// The rule who may record which stage of the series workflow: download and planning belong to the
/// physicists, contouring and drawing of the contours to the doctors.
/// </summary>
internal static class SerieWorkflowPermissions
{
    /// <summary>Refuses a change of workflow stages that the role of the signed-in user does not allow.</summary>
    /// <param name="user">The signed-in user.</param>
    /// <param name="physicistStagesChanged">Whether the download or the planning step is being changed.</param>
    /// <param name="doctorStageChanged">Whether the contouring and drawing stage is being changed.</param>
    /// <exception cref="ForbiddenException">Thrown when the user does not have the role a changed stage needs.</exception>
    public static void Demand(ICurrentUserService user, bool physicistStagesChanged, bool doctorStageChanged)
    {
        if (physicistStagesChanged && !user.IsInRole(UzivatelRole.Fyzik))
        {
            throw new ForbiddenException("Stažení a plánování může měnit pouze fyzik.");
        }

        if (doctorStageChanged && !user.IsInRole(UzivatelRole.Lekar))
        {
            throw new ForbiddenException("Zakreslení může měnit pouze lékař.");
        }
    }
}
