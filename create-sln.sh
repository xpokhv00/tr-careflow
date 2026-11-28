#!/usr/bin/env bash
# Run this once after installing .NET 8 SDK to wire up the solution file.
# From the rt-careflow/ directory:

set -e
cd "$(dirname "$0")"

dotnet new sln -n RT-CareFlow --force
dotnet sln add src/RT-CareFlow.Domain/RT-CareFlow.Domain.csproj
dotnet sln add src/RT-CareFlow.Application/RT-CareFlow.Application.csproj
dotnet sln add src/RT-CareFlow.Infrastructure/RT-CareFlow.Infrastructure.csproj
dotnet sln add src/RT-CareFlow.Api/RT-CareFlow.Api.csproj
dotnet sln add tests/RT-CareFlow.Application.Tests/RT-CareFlow.Application.Tests.csproj --solution-folder tests
dotnet sln add tests/RT-CareFlow.Infrastructure.Tests/RT-CareFlow.Infrastructure.Tests.csproj --solution-folder tests
dotnet sln add tests/RT-CareFlow.Api.Tests/RT-CareFlow.Api.Tests.csproj --solution-folder tests
echo "Solution created. Run: dotnet build"
