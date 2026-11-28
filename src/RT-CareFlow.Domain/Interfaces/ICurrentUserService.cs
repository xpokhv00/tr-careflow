using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Domain.Interfaces;

/// <summary>Tells who is performing the current operation, for the audit stamps, the processing logs and the role checks.</summary>
public interface ICurrentUserService
{
    /// <summary>Gets the name of the signed-in user, or a system name when nobody is signed in (for example in a background job).</summary>
    string UserName { get; }

    /// <summary>Tells whether the signed-in user works in the given role.</summary>
    /// <param name="role">The role to check.</param>
    /// <returns><c>true</c> for a signed-in user with that role; <c>false</c> otherwise, also when nobody is signed in.</returns>
    bool IsInRole(UzivatelRole role);
}
