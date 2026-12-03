# Guía para la defensa: DNS local, certificado propio y CI/CD

## Antes de empezar (una sola vez)

1. Certificados (ya generados en esta laptop): `sh scripts/generar-certificado.sh`
2. Doble clic en `scripts\activar-dns-local.cmd` y acepta el permiso de administrador.
3. Cierra y vuelve a abrir el navegador.

## El día de la defensa

1. Abre Docker Desktop.
2. En la carpeta del proyecto: `docker compose up -d`
3. Abre el runner: `powershell -ExecutionPolicy Bypass -File scripts\configurar-runner.ps1`
4. Entra a https://aquacontrol.test

## 1. DNS local

| Pieza | Archivo |
|---|---|
| Servidor DNS (CoreDNS en Docker, puerto 53 solo en 127.0.0.1) | `docker-compose.yml` (servicio `dns`), `dns/Corefile` |
| Zona `aquacontrol.test` (registros SOA, NS, A) | `dns/db.aquacontrol.test` |
| Windows pregunta a ese servidor solo por `*.aquacontrol.test` (regla NRPT) | `scripts/dns-local.ps1` |

Demostración:

```powershell
Resolve-DnsName aquacontrol.test
nslookup aquacontrol.test 127.0.0.1
docker compose logs dns --tail 10
```

`.test` está reservado para pruebas (RFC 6761): nunca choca con un dominio real. No se usa `.local`
porque lo emplea mDNS.

## 2. Certificado propio (autocertificación)

Cadena de dos niveles, creada con OpenSSL en `scripts/generar-certificado.sh`:

1. **CA raíz propia** (`ca.crt` / `ca.key`, 5 años). Tiene *name constraints*: solo puede firmar
   `aquacontrol.test` y `localhost`, así confiar en ella no permite suplantar otros sitios.
2. **CSR del servidor** y **certificado firmado por la CA** (397 días) con *Subject Alternative Names*.
3. **Caddy** usa ese certificado (`TLS_DIRECTIVE` en `.env`) y redirige HTTP a HTTPS.
4. Windows confía en la CA, por eso el navegador muestra el candado.

Demostración (Git Bash):

```bash
openssl x509 -in proxy/certs/server.crt -noout -subject -issuer -dates -ext subjectAltName
openssl verify -CAfile proxy/certs/ca.crt proxy/certs/server.crt
```

Las claves privadas están en `.gitignore`: nunca se suben al repositorio.

En producción, con un dominio real, se deja `TLS_DIRECTIVE` vacía y Caddy obtiene el certificado de Let's Encrypt.

## 3. CI/CD con runner propio

Archivo: `.github/workflows/ci-cd.yml`. El **runner** es un agente instalado en esta laptop
(`D:\actions-runner-aquacontrol`) que pide trabajos a GitHub y los ejecuta aquí.

```mermaid
flowchart LR
  P[git push a main] --> GH[GitHub Actions]
  GH --> CI[CI: instalar, probar, compilar]
  CI -->|si todo pasa| CD[CD: docker compose up, migraciones]
  CD --> V[Verificación HTTPS en aquacontrol.test]
```

- **CI** (integración continua): en cada push y pull request. Si una prueba falla, no se despliega.
- **CD** (despliegue continuo): solo en `main`; reconstruye las imágenes, aplica migraciones y comprueba que responde.
- Los secretos quedan en el `.env` de la laptop; no están en GitHub.
- El repositorio es privado: con un runner propio, un repositorio público permitiría ejecutar código ajeno.

Demostración en vivo: cambia un texto, `git commit`, `git push` y muestra la pestaña **Actions** y la ventana del runner.

## Para deshacer todo después

```powershell
powershell -ExecutionPolicy Bypass -File scripts\dns-local.ps1 -Quitar
```

El runner se elimina en GitHub: Settings → Actions → Runners → Remove.
