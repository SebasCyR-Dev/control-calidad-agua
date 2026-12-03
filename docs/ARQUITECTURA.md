# Control de calidad de agua — Arquitectura

Proyecto final de Taller de Ingeniería Web. Gestiona el muestreo y análisis de agua en comunidades,
con trazabilidad por técnico y ubicación geográfica, y una página pública de solo lectura.

## Stack (cumple las directrices del PDF)

| Directriz | Decisión |
|---|---|
| Backend con lenguaje tipado | **TypeScript + NestJS** |
| Frontend en cualquier framework | **React + Vite** (TypeScript) |
| Base de datos relacional | **PostgreSQL 16 + PostGIS** (ubicación geográfica precisa) |
| Microservicios | 3 servicios de dominio + API Gateway |
| Testing unitario en backend | **Jest** (dominio, casos de uso con repositorios en memoria, regla de dependencias) |
| Testing del frontend | **Vitest + Testing Library** (reglas de dominio, formato, cliente API, componentes, CSV) |
| Dominios y SSL | **Caddy** como proxy inverso con HTTPS automático (Let's Encrypt) |
| CI/CD (a previo aviso) | Pendiente; el repo ya está listo para un pipeline (tests + build de imágenes) |

## Vista general

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| C[Caddy :443]
  C -->|/| F[Frontend React]
  C -->|/api/*| G[API Gateway :3000]
  G --> A[auth-service :3001]
  G --> GE[geo-service :3002]
  G --> FI[field-service :3003]
  A --> DB[(PostgreSQL + PostGIS)]
  GE --> DB
  FI --> DB
```

Una sola instancia de PostgreSQL con **un schema por servicio** (`auth`, `geo`, `field`).
Los servicios **no usan claves foráneas entre schemas**: se referencian por UUID y se validan por HTTP.

## Arquitectura interna: limpia + hexagonal (puertos y adaptadores)

Cada microservicio (`auth-service`, `geo-service`) se organiza en tres capas con una **regla de dependencia**:
las capas internas no conocen a las externas.

```mermaid
flowchart LR
  subgraph Infraestructura [infrastructure/ — adaptadores]
    HTTP[Controllers · DTOs · Guards · Filtro de errores]
    PERS[Repositorios TypeORM · Consultas]
    EXT[Bcrypt · JWT · Almacén en disco]
  end
  subgraph Aplicacion [application/ — casos de uso]
    UC[CrearUsuario · IniciarSesion · CrearCuerpoAgua · AgregarMedio ...]
  end
  subgraph Dominio [domain/ — núcleo]
    ENT[Entidades · Value Objects · Reglas]
    PUE[Puertos: UsuarioRepositorio · AlmacenArchivos · HasheadorClaves ...]
  end
  HTTP --> UC
  UC --> ENT
  UC --> PUE
  PERS -. implementa .-> PUE
  EXT -. implementa .-> PUE
```

| Capa | Contiene | Puede importar |
|---|---|---|
| `domain/` | Entidades inmutables, value objects, reglas de negocio, errores de dominio y **puertos** (clases abstractas) | nada externo (solo `node:crypto`) |
| `application/` | **Casos de uso**: una clase = una acción del sistema (`ejecutar()`) | `domain/` |
| `infrastructure/` | **Adaptadores**: HTTP (controllers, DTOs), TypeORM, bcrypt, JWT, disco, seeders | `domain/` y `application/` |
| `*.module.ts` | **Raíz de composición**: conecta cada puerto con su adaptador | todo |

La regla **se verifica automáticamente**: `arquitectura.spec.ts` falla si `domain/` o `application/`
importan NestJS, TypeORM, bcrypt, Express, etc., o si una capa interna importa de una externa.

Como los casos de uso solo dependen de puertos, se prueban con **repositorios en memoria**
(`application/testing/en-memoria.ts`), sin base de datos, disco ni HTTP.

### Patrones de diseño aplicados

| Patrón | Dónde |
|---|---|
| **Arquitectura hexagonal / Ports & Adapters** | Puertos en `domain/puertos.ts`; adaptadores en `infrastructure/` |
| **Repository** | `UsuarioRepositorio`, `DepartamentoRepositorio`, `CuerpoAguaRepositorio`… con implementación TypeORM |
| **Use Case / Command** | Cada acción es una clase en `application/` |
| **Dependency Injection / Inversion of Control** | Los casos de uso reciben puertos por constructor; Nest los ensambla en el módulo |
| **Strategy / Adapter** | `AlmacenArchivos` (disco ↔ S3), `HasheadorClaves` (bcrypt ↔ argon2), `EmisorTokens` (JWT) intercambiables |
| **Factory method** | `Usuario.crear()`, `CuerpoAgua.crear()`, `Coordenadas.crear()` validan invariantes al construir |
| **Value Object** | `Coordenadas` (inmutable, siempre válida) |
| **Entidad inmutable** | `editar()`/`darDeBaja()` devuelven una instancia nueva |
| **Data Mapper** | Las entidades ORM se traducen a entidades de dominio en los repositorios |
| **CQRS ligero** | `CuerpoAguaRepositorio` (escritura) vs `CuerpoAguaConsultas` (lectura con modelos de lectura) |
| **Soft delete** | Baja lógica de usuarios y cuerpos de agua |
| **Exception translation** | `ErrorDeDominioFilter` traduce errores de dominio a HTTP; `errores-db` traduce restricciones SQL |
| **Guard / Decorator** | `JwtAuthGuard`, `RolesGuard`, `@Roles()`, `@CurrentUser()` |
| **DTO + Validation** | `class-validator` en la frontera HTTP |
| **API Gateway** | `gateway` como punto único de entrada |
| **Database per service (schema por servicio)** | `auth`, `geo`, `field` |

Los cuatro servicios (`auth-service`, `geo-service`, `field-service` y `gateway`) siguen esta misma estructura.

### El gateway

Único punto de entrada (`/api/*`, `/media/*`, `/evidencias/*`). En orden, cada petición pasa por:

1. **helmet** (cabeceras de seguridad) y **límites de tasa**: 10 intentos/min por IP en el login y 120/min en la página pública.
2. **Limpieza**: se descarta `x-internal-key` si viene de afuera.
3. **Validación del JWT** en el borde: sin token válido, la petición ni llega a los microservicios (los servicios lo vuelven a validar: defensa en profundidad).
4. **Proxy** según la **tabla de rutas** (`infrastructure/proxy/rutas.ts`), que es la única fuente de verdad de lo que se expone. Lo que no está en la tabla (`/internal/*`, por ejemplo) responde 404 aunque se envíe la clave de servicio.
5. **API pública agregada** (`/api/public/cuerpos-agua`): compone el catálogo de `geo-service` con el estado y el historial publicados de `field-service`. Es un caso de uso hexagonal con puertos `CatalogoGeograficoPublico` y `ResultadosPublicos`; el adaptador de geo está envuelto con un **Decorator de caché** (10 s, comparte consultas simultáneas y no guarda errores).

**Degradación controlada**: si `field-service` cae, la página pública sigue funcionando con estado `NO_DISPONIBLE` (y `historialDisponible: false` en el detalle, para no mostrar un historial vacío engañoso). Si cae `geo-service` no hay catálogo y responde 503. Las rutas privadas responden un 503 JSON uniforme si su servicio no está disponible.

Los archivos de `/media` y `/evidencias` se leen sin token (se cargan con `<img>`/`<video>`, que no envían cabeceras); sus nombres son UUID aleatorios y no se pueden modificar por esas rutas.

### Comunicación entre microservicios

`field-service` necesita nombres de técnicos (auth) y datos de cuerpos de agua (geo). Lo hace a través de
**puertos** (`CatalogoUsuarios`, `CatalogoGeografico`) cuyos adaptadores HTTP llaman a endpoints
`/internal/*` de los otros servicios, protegidos con una clave de servicio (`x-internal-key` =
`INTERNAL_API_KEY`, comparada en tiempo constante; si la variable no existe, se rechaza todo).
El gateway **no enruta** `/internal` ni `/public` hacia afuera: solo son accesibles por la red de Docker.
Si un servicio no responde, `field-service` contesta **503** con un mensaje claro en vez de un error genérico.

## Responsabilidades por servicio

| Servicio | Schema | Responsabilidad |
|---|---|---|
| `gateway` | — | Punto de entrada `/api`, valida JWT, enruta, y agrega datos para la página pública |
| `auth-service` | `auth` | Login, usuarios `ADMIN`/`TECNICO` (crear, editar, dar de baja lógica) |
| `geo-service` | `geo` | Departamentos, municipios, comunidades, cuerpos de agua (tipo, ubicación, galería) |
| `field-service` | `field` | Salidas de campo, técnicos asignados, muestreos (turbidez, caudal, pH, oxígeno disuelto y temperatura), publicación |

## Reglas de negocio (del PDF)

- **Turbidez (NTU):** `<1` muy clara · `1–5` clara · `5–10` ligeramente turbia · `10–50` turbia · `>50` muy turbia.
  Los límites son inclusivos por arriba (5 → clara, 10 → ligeramente turbia, 50 → turbia).
- **Caudal:** `A = ancho × profundidad media`, `Q = A × V` (m³/s). Ejemplo del PDF: 5 × 1.5 × 0.8 = 6 m³/s.
- **Estado de un cuerpo de agua** (página pública) = clasificación de su **último muestreo de turbidez publicado**; sin datos → `SIN_DATOS`.
- **Salida de campo** sin muestreos registrados se puede editar y eliminar; con muestreos queda bloqueada.
- `fecha_fin >= fecha_inicio` en toda salida de campo.
- El técnico registra muestreos (queda en `BORRADOR`); el administrador los revisa y **publica**.
- Solo lo `PUBLICADO` aparece en la página pública.

- **pH** (0–14): `<6.5` ácida · `6.5–8.5` adecuada · `>8.5` alcalina.
- **Oxígeno disuelto (mg/L)** (0–25): `<2` crítico · `2 a <4` bajo · `4 a <6` aceptable · `≥6` bueno.
- **Temperatura (°C)** (−5 a 60): se registra y muestra, sin clasificación.
- Los valores se redondean a 2 decimales **antes** de clasificar.

Estas reglas viven como funciones puras en
[`services/field-service/src/analisis`](../services/field-service/src/analisis) y tienen tests unitarios.
El frontend replica la clasificación (`shared/lib/domain.ts`) solo para la vista previa en vivo; la
clasificación oficial siempre la calcula el backend.

## Permisos

| Acción | ADMIN | TECNICO |
|---|:-:|:-:|
| Gestionar usuarios | ✔ | |
| Gestionar comunidades y cuerpos de agua | ✔ | |
| Registrar salidas de campo | ✔ | |
| Ver salidas de campo | todas (filtro departamento / cuerpo de agua / técnico) | solo las suyas |
| Registrar muestreos | | ✔ |
| Revisar y publicar análisis, escribir artículo | ✔ | |
| Reporte de análisis por comunidad | ✔ | |

## Endpoints previstos

| Método | Ruta | Servicio | Rol |
|---|---|---|---|
| POST | `/api/auth/login` | auth | público |
| GET/POST/PATCH | `/api/usuarios` · `DELETE /api/usuarios/:id` (baja) | auth | ADMIN |
| CRUD | `/api/departamentos`, `/api/municipios`, `/api/comunidades` | geo | ADMIN |
| CRUD | `/api/cuerpos-agua` · `POST /api/cuerpos-agua/:id/medios` | geo | ADMIN |
| CRUD | `/api/salidas-campo` | field | ADMIN (lectura TECNICO) |
| POST | `/api/salidas-campo/:id/muestreos` (`tipo`: TURBIDEZ, CAUDAL, PH, OXIGENO_DISUELTO, TEMPERATURA; `valor` para los tres últimos) | field | TECNICO |
| GET | `/api/muestreos/pendientes` (cola de revisión) | field | ADMIN |
| PATCH | `/api/muestreos/:id/publicar` | field | ADMIN |
| GET | `/api/reportes/comunidades` | field | ADMIN |
| GET | `/api/public/cuerpos-agua` · `/api/public/cuerpos-agua/:id` | gateway | público |

## Modelo de datos

Ver [`db/init.sql`](../db/init.sql).

```mermaid
erDiagram
  USUARIOS { uuid id PK; text email; text rol; bool activo }
  DEPARTAMENTOS ||--o{ MUNICIPIOS : tiene
  MUNICIPIOS ||--o{ COMUNIDADES : tiene
  COMUNIDADES ||--o{ CUERPOS_AGUA : tiene
  CUERPOS_AGUA ||--o{ MEDIOS : galeria
  SALIDAS_CAMPO ||--o{ SALIDA_TECNICOS : asigna
  SALIDAS_CAMPO ||--o{ SALIDA_CUERPOS_AGUA : evalua
  SALIDAS_CAMPO ||--o{ MUESTREOS : registra
  MUESTREOS ||--o| ANALISIS_TURBIDEZ : detalle
  MUESTREOS ||--o| ANALISIS_CAUDAL : detalle
  MUESTREOS ||--o| ANALISIS_PARAMETRO : "pH / oxígeno / temperatura"
  MUESTREOS ||--o{ MUESTREO_MEDIOS : galeria
```

### Sección "Investigación" del PDF: pH, oxígeno disuelto y temperatura

Implementados como nuevos tipos de muestreo. Los tres comparten la tabla `field.analisis_parametro`
(`muestreo_id`, `valor`, `clasificacion` nula para temperatura), en lugar de una tabla por parámetro:
solo guardan un valor numérico y así añadir otro parámetro es una constante de dominio, no una migración.
Para bases existentes: [`db/migrations/002-parametros.sql`](../db/migrations/002-parametros.sql).

## Arquitectura del frontend

`frontend/src` está organizado por **funcionalidades** (`features/`) más una capa compartida:

| Carpeta | Contenido |
|---|---|
| `app/` | Raíz: rutas (con carga diferida), layouts público/panel, tema, `ErrorBoundary` |
| `features/*` | `auth`, `publico`, `panel`, `salidas`, `cuerpos`, `localidades`, `usuarios`, `reportes` (páginas + consultas TanStack Query) |
| `shared/ui` | Sistema de componentes: `Button`, `Field`/`Input`, `Modal`, `MultiSelect`, `Card`, tabla, toasts… |
| `shared/components` | Componentes de dominio: mapas Leaflet, galería, gráficos, insignias de estado, resultados |
| `shared/api` | Fachada `client.ts` (JWT, errores tipados) y tipos del contrato |
| `shared/lib` | Reglas de dominio puras y formato (probadas con Vitest) |
| `styles` | Tokens de diseño (modo claro/oscuro) y CSS por capas |

Patrones: **Compound Components** (`Field`, `Card.Header/Body`), **Context Providers** (Auth, Tema, Toasts),
**Route Guards** (`RequireAuth`, `RequireRole`), **Custom Hooks** (`useValidacionEnVivo`), **Strategy por
tabla** (`TIPOS_MUESTREO` decide icono, unidad, formulario y vista de resultado por tipo), **Facade** (cliente
API), **Error Boundary**, **Server-state cache** (TanStack Query) y **code splitting** por ruta.

## Hoja de ruta sugerida

1. ✔ Estructura, Docker, SSL, esquema SQL, dominio de análisis con tests
2. ✔ `auth-service`: login JWT, usuarios, guards por rol, arquitectura hexagonal, tests
3. ✔ `geo-service`: catálogo geográfico, cuerpos de agua con PostGIS, galería de medios, lectura pública
4. ✔ `field-service`: salidas de campo, muestreos (turbidez/caudal), evidencias, publicación, reporte por comunidad
5. ✔ `gateway`: validación JWT en el borde, rutas, límites de tasa, helmet y endpoint agregado de la página pública
6. ✔ Frontend: login, paneles admin/técnico, mapa, página pública, reportes con CSV
7. ✔ Parámetros de investigación: pH, oxígeno disuelto y temperatura
8. Despliegue con dominio real + CI/CD
