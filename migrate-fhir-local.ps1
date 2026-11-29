param(
    [switch]$Apply,
    [string]$SqlitePath = '.local/rtcareflow-fhir.db',
    [string]$Dataset = 'rtcareflow-local'
)

$ErrorActionPreference = 'Stop'
if (-not $env:RTCAREFLOW_MIGRATION_SOURCE) {
    throw 'Set RTCAREFLOW_MIGRATION_SOURCE to the read-only MSSQL source connection string.'
}

Push-Location $PSScriptRoot
try {
    $dbPath = if ([System.IO.Path]::IsPathRooted($SqlitePath)) {
        [System.IO.Path]::GetFullPath($SqlitePath)
    } else {
        [System.IO.Path]::GetFullPath((Join-Path (Get-Location).Path $SqlitePath))
    }
    $env:Fhir__Dataset = $Dataset
    $env:ConnectionStrings__Sqlite = "Data Source=$dbPath;Foreign Keys=True"
    $migrationArguments = @()
    if ($Apply) {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dbPath) | Out-Null
        $migrationArguments += '--apply'
    }
    $migrationProject = Join-Path $PSScriptRoot 'tools/FhirMigration'
    dotnet build $migrationProject --nologo --disable-build-servers -m:1
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $migration = Join-Path $migrationProject 'bin/Debug/net8.0/FhirMigration.dll'
    dotnet $migration @migrationArguments
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
