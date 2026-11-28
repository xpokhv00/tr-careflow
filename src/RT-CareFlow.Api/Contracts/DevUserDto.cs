using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Api.Contracts;

/// <summary>A worker offered by the development sign-in.</summary>
/// <param name="UzivatelID">Identifier of the worker.</param>
/// <param name="ExternalID">Identifier of the worker in the external identity system, when known.</param>
/// <param name="FullName">Surname followed by the first name.</param>
/// <param name="Role">Whether the worker is a doctor or a physicist.</param>
public sealed record DevUserDto(int UzivatelID, string? ExternalID, string FullName, UzivatelRole Role);

/// <summary>Result of the development sign-in.</summary>
/// <param name="Token">The JWT to send as a bearer token.</param>
/// <param name="ExpiresIn">Lifetime of the token in seconds.</param>
/// <param name="User">The signed-in worker.</param>
public sealed record DevTokenResponse(string Token, int ExpiresIn, DevUserDto User);
