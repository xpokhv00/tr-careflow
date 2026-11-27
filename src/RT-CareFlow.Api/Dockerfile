FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY ["src/RT-CareFlow.Api/RT-CareFlow.Api.csproj", "src/RT-CareFlow.Api/"]
COPY ["src/RT-CareFlow.Application/RT-CareFlow.Application.csproj", "src/RT-CareFlow.Application/"]
COPY ["src/RT-CareFlow.Domain/RT-CareFlow.Domain.csproj", "src/RT-CareFlow.Domain/"]
COPY ["src/RT-CareFlow.Infrastructure/RT-CareFlow.Infrastructure.csproj", "src/RT-CareFlow.Infrastructure/"]
RUN dotnet restore "src/RT-CareFlow.Api/RT-CareFlow.Api.csproj"

COPY . .
WORKDIR "/src/src/RT-CareFlow.Api"
RUN dotnet build "RT-CareFlow.Api.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "RT-CareFlow.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "RT-CareFlow.Api.dll"]
