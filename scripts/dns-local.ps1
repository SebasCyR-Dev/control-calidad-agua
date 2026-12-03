# Activa o desactiva en Windows el dominio local de la defensa (pide permisos de administrador).
#   powershell -ExecutionPolicy Bypass -File scripts\dns-local.ps1            -> activar
#   powershell -ExecutionPolicy Bypass -File scripts\dns-local.ps1 -Quitar    -> deshacer todo
# Solo hace dos cambios, ambos reversibles:
#   1. Confia en nuestra CA (proxy\certs\ca.crt) en el almacen "Entidades de certificacion raiz".
#   2. Crea una regla DNS (NRPT): solo *.aquacontrol.test se pregunta a 127.0.0.1 (CoreDNS en Docker).
param([switch]$Quitar)
$ErrorActionPreference = 'Stop'

$dominio = 'aquacontrol.test'
$marca = 'AquaControl DNS local'
$ca = Join-Path $PSScriptRoot '..\proxy\certs\ca.crt'

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) {
    $argumentos = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    if ($Quitar) { $argumentos += ' -Quitar' }
    Start-Process powershell -Verb RunAs -ArgumentList $argumentos
    return
}

try {
    # Limpia reglas anteriores para que ejecutar dos veces no las duplique
    Get-DnsClientNrptRule | Where-Object { $_.Comment -eq $marca } | ForEach-Object { Remove-DnsClientNrptRule -Name $_.Name -Force }
    Get-ChildItem Cert:\LocalMachine\Root | Where-Object { $_.Subject -like '*CN=AquaControl CA local*' } | Remove-Item

    if ($Quitar) {
        Clear-DnsClientCache
        Write-Host 'Listo: se quitaron la regla DNS y la CA.' -ForegroundColor Green
    }
    else {
        if (-not (Test-Path $ca)) { throw "No existe $ca. Ejecuta primero: sh scripts/generar-certificado.sh" }
        Import-Certificate -FilePath $ca -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
        Write-Host '1/2 CA propia agregada a las raices de confianza.' -ForegroundColor Green
        Add-DnsClientNrptRule -Namespace $dominio, ".$dominio" -NameServers '127.0.0.1' -Comment $marca
        Clear-DnsClientCache
        Write-Host "2/2 Regla DNS creada: $dominio -> servidor 127.0.0.1" -ForegroundColor Green
        Start-Sleep -Seconds 1
        try {
            Resolve-DnsName $dominio -Type A | Format-Table Name, Type, IPAddress -AutoSize | Out-Host
            Write-Host "Abre https://$dominio (cierra y vuelve a abrir el navegador)." -ForegroundColor Cyan
        }
        catch {
            Write-Host 'El nombre aun no resuelve. Levanta el sistema: docker compose up -d' -ForegroundColor Yellow
        }
    }
}
catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
}
Read-Host 'Pulsa Enter para cerrar'
