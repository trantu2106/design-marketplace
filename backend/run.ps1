$envFile = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path -LiteralPath $envFile -PathType Leaf)) {
    Write-Error 'Missing backend\.env. Copy .env.example to .env and fill in your database settings.'
    exit 1
}

$settings = @{}
$lineNumber = 0
foreach ($line in Get-Content -LiteralPath $envFile) {
    $lineNumber++
    $trimmedLine = $line.Trim()
    if ([string]::IsNullOrWhiteSpace($trimmedLine) -or $trimmedLine.StartsWith('#')) {
        continue
    }

    $separator = $trimmedLine.IndexOf('=')
    if ($separator -le 0) {
        Write-Error "Invalid setting in backend\.env at line $lineNumber. Use KEY=value format."
        exit 1
    }

    $name = $trimmedLine.Substring(0, $separator).Trim()
    $value = $trimmedLine.Substring($separator + 1).Trim()
    if ($name -notin @('DB_URL', 'DB_USERNAME', 'DB_PASSWORD', 'JWT_SECRET')) {
        Write-Error "Unsupported setting name in backend\.env at line $lineNumber."
        exit 1
    }

    $settings[$name] = $value
}

foreach ($name in @('DB_URL', 'DB_USERNAME', 'JWT_SECRET')) {
    if ([string]::IsNullOrWhiteSpace($settings[$name])) {
        Write-Error "Set $name in backend\.env before starting the backend."
        exit 1
    }
}

if ($settings['DB_URL'].Contains('HOST:PORT')) {
    Write-Error 'Replace the HOST:PORT placeholder in backend\.env with your Railway database address.'
    exit 1
}
if ($settings['JWT_SECRET'] -eq 'replace-with-a-random-secret-at-least-32-characters-long') {
    Write-Error 'Replace the JWT_SECRET placeholder in backend\.env before starting the backend.'
    exit 1
}

foreach ($name in @('DB_URL', 'DB_USERNAME', 'DB_PASSWORD', 'JWT_SECRET')) {
    if ($settings.ContainsKey($name)) {
        [Environment]::SetEnvironmentVariable($name, $settings[$name], 'Process')
    }
}

$mavenWrapper = Join-Path $PSScriptRoot 'mvnw.cmd'
$pomFile = Join-Path $PSScriptRoot 'pom.xml'
& $mavenWrapper -f $pomFile spring-boot:run
exit $LASTEXITCODE
