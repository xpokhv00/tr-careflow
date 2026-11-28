namespace RT_CareFlow.Domain.Interfaces;

/// <summary>Tells who is performing the current operation, for the audit stamps and the processing logs.</summary>
public interface ICurrentUserService
{
    /// <summary>Gets the name of the signed-in user, or a system name when nobody is signed in (for example in a background job).</summary>
    string UserName { get; }
}
