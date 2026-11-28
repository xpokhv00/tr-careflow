using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Domain.Interfaces;

public interface ICurrentUserService
{
    string UserName { get; }
    bool IsInRole(UzivatelRole role);
}
