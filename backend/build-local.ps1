$ErrorActionPreference = 'Stop'

$backendRoot = $PSScriptRoot
$repositoryRoot = (Resolve-Path (Join-Path $backendRoot '..')).Path

& (Join-Path $backendRoot 'stop-local.ps1')

Push-Location $repositoryRoot
try {
    Write-Host 'Building backend JAR (skip tests)...'
    & mvn -f backend/pom.xml -DskipTests package
    if ($LASTEXITCODE -ne 0) {
        throw "Maven package failed with exit code $LASTEXITCODE"
    }
    Write-Host 'Build OK: backend/target/sireva-backend-0.1.0-SNAPSHOT.jar'
} finally {
    Pop-Location
}
