$ErrorActionPreference = 'Stop'
$runtime = Get-Command node.exe -ErrorAction SilentlyContinue
if ($runtime) {
    $node = $runtime.Source
} else {
    $node = Join-Path $env:LOCALAPPDATA 'PawBoxRuntime/node-v24.11.1-win-x64/node.exe'
}
if (!(Test-Path -LiteralPath $node)) { throw 'Install Node.js 24 or later before running Paw&Box.' }
$env:Path = "$(Split-Path -Parent $node);$env:Path"
Push-Location -LiteralPath $PSScriptRoot
try {
    $dependencies = 'express', 'qrcode', 'google-auth-library', 'multer', 'mongodb'
    $missing = $dependencies | Where-Object { !(Test-Path -LiteralPath "node_modules/$_/package.json") }
    if ($missing) {
        npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    }
    & $node server.js
} finally {
    Pop-Location
}
