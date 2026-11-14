$ErrorActionPreference = 'Stop'

function Stop-ProcessOnPort {
    param([int]$Port)

    $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if (-not $connections) {
        return $false
    }

    $stopped = $false
    foreach ($connection in $connections) {
        $processId = $connection.OwningProcess
        if (-not $processId) { continue }
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if ($process) {
            Write-Host "Stopping $($process.ProcessName) (PID $processId) on port $Port..."
            Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
            $stopped = $true
        }
    }
    return $stopped
}

$stopped8081 = Stop-ProcessOnPort -Port 8081
if ($stopped8081) {
    Start-Sleep -Seconds 2
    Write-Host 'Backend on port 8081 stopped.'
} else {
    Write-Host 'No process listening on port 8081.'
}

$jarName = 'sireva-backend-0.1.0-SNAPSHOT.jar'
Get-CimInstance Win32_Process -Filter "Name = 'java.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$jarName*" } |
    ForEach-Object {
        Write-Host "Stopping java PID $($_.ProcessId) running $jarName..."
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 1
    }
