$ErrorActionPreference = 'Stop'

$backendRoot = $PSScriptRoot
$repositoryRoot = (Resolve-Path (Join-Path $backendRoot '..')).Path
$javaHomes = @(
    $env:JAVA_HOME
    [Environment]::GetEnvironmentVariable('JAVA_HOME', 'User')
)
$javaCommand = Get-Command java.exe -ErrorAction SilentlyContinue
if ($javaCommand) {
    $javaHomes += Split-Path -Parent (Split-Path -Parent $javaCommand.Source)
}
$managedJdkRoot = Join-Path $env:USERPROFILE '.jdk\jdk-21'
$javaHomes += $managedJdkRoot
$javaHomes += @(Get-ChildItem -LiteralPath $managedJdkRoot -Directory -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending | ForEach-Object { $_.FullName })
$javaHome = $null
foreach ($candidateHome in $javaHomes) {
    if (-not $candidateHome) {
        continue
    }

    $releaseFile = Join-Path $candidateHome 'release'
    $candidateJava = Join-Path $candidateHome 'bin\java.exe'
    if ((Test-Path -LiteralPath $candidateJava -PathType Leaf) -and
        (Select-String -LiteralPath $releaseFile -Pattern '^JAVA_VERSION="21(?:\.|")' -Quiet -ErrorAction SilentlyContinue)) {
        $javaHome = $candidateHome
        break
    }
}
if (-not $javaHome) {
    throw 'Java 21 is required. Set JAVA_HOME to a Java 21 JDK installation.'
}
$javaExecutable = Join-Path $javaHome 'bin\java.exe'
$env:JAVA_HOME = $javaHome
$env:Path = (Join-Path $javaHome 'bin') + ';' + $env:Path

& (Join-Path $backendRoot 'stop-local.ps1')

Push-Location $repositoryRoot
try {
    Write-Host 'Cleaning previous build and building backend JAR (skip tests)...'
    & mvn -f backend\pom.xml -DskipTests clean package
    if ($LASTEXITCODE -ne 0) {
        throw "Maven package failed with exit code $LASTEXITCODE"
    }
    Write-Host 'Build OK: backend/target/sireva-backend-0.1.0-SNAPSHOT.jar'
} finally {
    Pop-Location
}
