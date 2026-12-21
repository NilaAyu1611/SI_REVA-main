$ErrorActionPreference = 'Stop'

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$environmentFile = Join-Path $repositoryRoot '.env'
$applicationJar = Join-Path $PSScriptRoot 'target\sireva-backend-0.1.0-SNAPSHOT.jar'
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

if (-not (Test-Path -LiteralPath $environmentFile)) {
    throw "Root .env file was not found: $environmentFile"
}

if (-not (Test-Path -LiteralPath $applicationJar)) {
    throw "Backend JAR was not found: $applicationJar. Run: npm run backend:build"
}

$jarInfo = Get-Item -LiteralPath $applicationJar
# JAR tipis (~250 KB) = mvn package gagal/terputus (biasanya backend masih jalan saat rebuild).
if ($jarInfo.Length -lt 5MB) {
    throw @"
Backend JAR tidak lengkap (ukuran $($jarInfo.Length) byte; butuh JAR Spring Boot ~20+ MB).
Penyebab umum: 'mvn package' gagal karena file JAR masih terkunci proses Java lama.

Langkah:
  1. npm run backend:stop
  2. npm run backend:build
  3. npm run backend
"@
}

$databaseLine = Get-Content -LiteralPath $environmentFile |
    Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } |
    Select-Object -First 1

if (-not $databaseLine) {
    throw 'DATABASE_URL was not found in the root .env file.'
}

$databaseUrl = $databaseLine -replace '^\s*DATABASE_URL\s*=\s*', ''
$databaseUrl = $databaseUrl.Trim()
if ($databaseUrl.Length -ge 2 -and
    (($databaseUrl.StartsWith('"') -and $databaseUrl.EndsWith('"')) -or
     ($databaseUrl.StartsWith("'") -and $databaseUrl.EndsWith("'")))) {
    $databaseUrl = $databaseUrl.Substring(1, $databaseUrl.Length - 2)
}

$parsedUrl = $null
if (-not [Uri]::TryCreate($databaseUrl, [UriKind]::Absolute, [ref]$parsedUrl) -or
    $parsedUrl.Scheme -notin @('postgres', 'postgresql')) {
    throw 'DATABASE_URL must be a valid postgres:// or postgresql:// URL.'
}

$credentials = $parsedUrl.UserInfo -split ':', 2
if ($credentials.Count -ne 2 -or -not $credentials[0] -or -not $credentials[1]) {
    throw 'DATABASE_URL must contain a database username and password.'
}

$databaseName = [Uri]::UnescapeDataString($parsedUrl.AbsolutePath.TrimStart('/'))
if (-not $databaseName) {
    throw 'DATABASE_URL must include a database name.'
}

$queryParameters = @($parsedUrl.Query.TrimStart('?') -split '&' | Where-Object { $_ })
if (-not ($queryParameters | Where-Object { $_ -match '^currentSchema=' })) {
    $queryParameters += 'currentSchema=sireva'
}
if (-not ($queryParameters | Where-Object { $_ -match '^sslmode=' })) {
    $isLocalHost = $parsedUrl.Host -in @('localhost', '127.0.0.1', '::1')
    $queryParameters += if ($isLocalHost) { 'sslmode=disable' } else { 'sslmode=require' }
}
if ($parsedUrl.Host -match 'pooler\.supabase\.com' -and
    -not ($queryParameters | Where-Object { $_ -match '^prepareThreshold=' })) {
    $queryParameters += 'prepareThreshold=0'
}

$env:DB_URL = "jdbc:postgresql://$($parsedUrl.Host):$($parsedUrl.Port)/$databaseName`?$($queryParameters -join '&')"
$env:DB_USERNAME = [Uri]::UnescapeDataString($credentials[0])
$env:DB_PASSWORD = [Uri]::UnescapeDataString($credentials[1])
$env:SPRING_DATASOURCE_URL = $env:DB_URL
$env:SPRING_DATASOURCE_USERNAME = $env:DB_USERNAME
$env:SPRING_DATASOURCE_PASSWORD = $env:DB_PASSWORD

foreach ($line in Get-Content -LiteralPath $environmentFile) {
    if ($line -match '^\s*#' -or $line -notmatch '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
        continue
    }
    $key = $Matches[1]
    if ($key -notin @(
            'WEB_PUSH_VAPID_PUBLIC_KEY',
            'WEB_PUSH_VAPID_PRIVATE_KEY',
            'WEB_PUSH_VAPID_SUBJECT',
            'SIREVA_PUBLIC_ORIGIN'
        )) {
        continue
    }
    $value = $Matches[2].Trim()
    if ($value.Length -ge 2 -and
        (($value.StartsWith('"') -and $value.EndsWith('"')) -or
         ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    Set-Item -Path "Env:$key" -Value $value
}

Write-Host "Database host: $($parsedUrl.Host):$($parsedUrl.Port); database: $databaseName"
Write-Host "Supabase pooler username detected: $($env:DB_USERNAME.StartsWith('postgres.'))"
Write-Host 'Starting SIREVA Spring Boot on port 8081. Database credentials are not displayed.'
& $javaExecutable -jar $applicationJar --server.port=8081