param(
    [string]$SqlitePath = '.local/rtcareflow-fhir.db',
    [ValidateRange(1, 65535)]
    [int]$Port = 5055,
    [string]$Dataset = 'rtcareflow-local',
    [string]$FhirUrl = 'http://127.0.0.1:52773/fhir/r4'
)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $dbPath = if ([System.IO.Path]::IsPathRooted($SqlitePath)) {
        [System.IO.Path]::GetFullPath($SqlitePath)
    } else {
        [System.IO.Path]::GetFullPath((Join-Path (Get-Location).Path $SqlitePath))
    }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dbPath) | Out-Null
    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:Database__Provider = 'Sqlite'
    $env:ConnectionStrings__Sqlite = "Data Source=$dbPath;Foreign Keys=True"
    $env:Fhir__Enabled = 'true'
    $env:Fhir__Dataset = $Dataset
    $env:Fhir__BaseUrl = $FhirUrl
    $env:Outbox__Enabled = 'false'

    $apiRoot = Join-Path $PSScriptRoot 'src/RT-CareFlow.Api'
    dotnet build $apiRoot --nologo --disable-build-servers -m:1
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $api = Join-Path $apiRoot 'bin/Debug/net8.0/RT-CareFlow.Api.dll'
    dotnet $api --contentRoot $apiRoot --urls "http://127.0.0.1:$Port"
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
