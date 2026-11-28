@echo off
REM Run this once after installing .NET 8 SDK to wire up the solution file.
REM From the rt-careflow\ directory.

cd /d "%~dp0"
dotnet new sln -n RT-CareFlow --force
dotnet sln add src\RT-CareFlow.Domain\RT-CareFlow.Domain.csproj
dotnet sln add src\RT-CareFlow.Application\RT-CareFlow.Application.csproj
dotnet sln add src\RT-CareFlow.Infrastructure\RT-CareFlow.Infrastructure.csproj
dotnet sln add src\RT-CareFlow.Api\RT-CareFlow.Api.csproj
dotnet sln add tests\RT-CareFlow.Application.Tests\RT-CareFlow.Application.Tests.csproj --solution-folder tests
dotnet sln add tests\RT-CareFlow.Infrastructure.Tests\RT-CareFlow.Infrastructure.Tests.csproj --solution-folder tests
dotnet sln add tests\RT-CareFlow.Api.Tests\RT-CareFlow.Api.Tests.csproj --solution-folder tests
echo Solution created. Run: dotnet build
