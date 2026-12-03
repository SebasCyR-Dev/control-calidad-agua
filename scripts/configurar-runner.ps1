# Registra esta laptop como runner propio (self-hosted) de GitHub Actions.
# El token se obtiene en: repositorio > Settings > Actions > Runners > New self-hosted runner
# (en la linea ".\config.cmd ... --token XXXX"). Caduca en 1 hora y no se guarda.
param(
    [string]$Repo = 'https://github.com/SebasCyR-Dev/control-calidad-agua',
    [string]$RunnerDir = 'D:\actions-runner-aquacontrol'
)
$ErrorActionPreference = 'Stop'
$proyecto = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

# Ruta estable de node/pnpm (las rutas temporales de fnm desaparecen al cerrar la terminal)
$fnm = Join-Path $env:APPDATA 'fnm\aliases\default'
if (Test-Path $fnm) { $env:PATH = "$fnm;$env:PATH" }

if (-not (Test-Path (Join-Path $RunnerDir '.runner'))) {
    $seguro = Read-Host 'Pega el token de registro del runner' -AsSecureString
    $token = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro))
    & "$RunnerDir\config.cmd" --url $Repo --token $token.Trim() --name laptop-aquacontrol --labels aquacontrol --work _work --unattended --replace
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo registrar el runner (revisa el token y la URL).' }
}

# Configuracion de Git propia del runner: "helper =" vacio anula los ayudantes de credenciales,
# asi el runner no usa ni borra las credenciales de GitHub guardadas en Windows
# (el pipeline usa su propio token temporal).
$gitconfig = Join-Path $RunnerDir 'gitconfig-runner'
@('[credential]', "`thelper =") | Set-Content -Path $gitconfig -Encoding ascii

# Variables que ven los trabajos.
@(
    "AQUA_ENV_FILE=$proyecto\.env"
    "AQUA_CA=$proyecto\proxy\certs\ca.crt"
    "GIT_CONFIG_GLOBAL=$gitconfig"
    'GIT_TERMINAL_PROMPT=0'
    'GCM_INTERACTIVE=never'
) | Set-Content -Path (Join-Path $RunnerDir '.env') -Encoding ascii

Write-Host 'Runner listo. Dejalo abierto: aqui veras como ejecuta el pipeline (Ctrl+C para detener).' -ForegroundColor Green
& "$RunnerDir\run.cmd"
