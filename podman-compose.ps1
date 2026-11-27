# RT-CareFlow dev helper — sets DOCKER_HOST to Podman and delegates to docker compose
# Usage:
#   .\podman-compose.ps1 up
#   .\podman-compose.ps1 up mssql          (only the DB)
#   .\podman-compose.ps1 down
#   .\podman-compose.ps1 logs -f api

$env:DOCKER_HOST = "npipe:////./pipe/podman-machine-default"
docker compose @args
