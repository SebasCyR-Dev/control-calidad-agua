#!/usr/bin/env node
/**
 * Datos de demostración para el sistema de control de calidad de agua.
 *
 *   node scripts/seed-demo.mjs            # carga los datos (se niega si ya hay cuerpos de agua)
 *   node scripts/seed-demo.mjs --force    # carga igualmente
 *
 * Usa la API real (a través del gateway), así que ejercita todo el sistema.
 * Lee ADMIN_EMAIL / ADMIN_PASSWORD / HTTPS_PORT del archivo .env (o del entorno).
 * Requiere Node 18+ y que `docker compose up` esté corriendo.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

// ───────────── configuración ─────────────
function leerEnv() {
  const archivo = join(RAIZ, '.env');
  const env = { ...process.env };
  if (existsSync(archivo)) {
    for (const linea of readFileSync(archivo, 'utf8').split(/\r?\n/)) {
      const m = linea.match(/^([A-Z_]+)=(.*)$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2];
    }
  }
  return env;
}
const env = leerEnv();
const puerto = env.HTTPS_PORT && env.HTTPS_PORT !== '443' ? `:${env.HTTPS_PORT}` : '';
const API = env.API_URL ?? `https://${env.DOMAIN ?? 'localhost'}${puerto}`;
if (new URL(API).hostname === 'localhost') process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // certificado local de Caddy
const ADMIN = { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD };
const CLAVE_TECNICOS = 'Tecnico-2026';
const FORZAR = process.argv.includes('--force');

if (!ADMIN.email || !ADMIN.password) {
  console.error('Falta ADMIN_EMAIL / ADMIN_PASSWORD (defínelos en .env).');
  process.exit(1);
}

// ───────────── cliente HTTP ─────────────
async function http(metodo, ruta, cuerpo, token) {
  const respuesta = await fetch(API + ruta, {
    method: metodo,
    headers: {
      ...(cuerpo && !(cuerpo instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: cuerpo instanceof FormData ? cuerpo : cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await respuesta.text();
  let datos;
  try { datos = JSON.parse(texto); } catch { datos = texto; }
  if (!respuesta.ok) {
    throw new Error(`${metodo} ${ruta} → ${respuesta.status} ${typeof datos === 'string' ? datos : datos.message}`);
  }
  return datos;
}
const login = async (email, password) => (await http('POST', '/api/auth/login', { email, password })).accessToken;

// ───────────── imágenes PNG generadas (sin dependencias) ─────────────
const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (tipo, datos) => {
  const largo = Buffer.alloc(4); largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
};
function png(ancho, alto, pixel) {
  const fila = ancho * 3 + 1;
  const crudo = Buffer.alloc(fila * alto);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const [r, g, b] = pixel(x / ancho, y / alto, x, y);
      const i = y * fila + 1 + x * 3;
      crudo[i] = r; crudo[i + 1] = g; crudo[i + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0); ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(crudo, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const ruido = (x, y, s) => {
  const n = Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453;
  return n - Math.floor(n);
};
const mezclar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** Paisaje acuático: cielo con degradado, sol, montañas y agua con ondas. */
function paisaje(semilla, [cieloA, cieloB, agua, montana]) {
  return png(720, 450, (u, v, x, y) => {
    const horizonte = 0.52;
    if (v < horizonte) {
      let c = mezclar(cieloA, cieloB, v / horizonte);
      const sol = Math.hypot(u - (0.3 + (semilla % 5) * 0.1), v - 0.2);
      if (sol < 0.18) c = mezclar(c, [255, 244, 214], Math.max(0, 1 - sol / 0.18) ** 1.5);
      const cresta = horizonte - 0.08 - 0.07 * Math.sin(u * 6 + semilla) - 0.04 * Math.sin(u * 15 + semilla * 2);
      return v > cresta ? mezclar(montana, c, 0.25 + 0.2 * ruido(x, y, semilla)) : c;
    }
    const prof = (v - horizonte) / (1 - horizonte);
    const onda = Math.sin(u * 40 + prof * 25 + semilla) * 0.06 + (ruido(x, y, semilla) - 0.5) * 0.05;
    return mezclar(mezclar(agua, [10, 30, 60], prof * 0.6), [255, 255, 255], Math.max(0, onda * (1 - prof)));
  });
}

/** Foto de muestra: el color depende de la turbidez (más turbia = más marrón). */
function muestra(ntu, semilla) {
  const t = Math.min(1, ntu / 80);
  const base = mezclar([140, 205, 225], [150, 110, 70], t);
  return png(480, 320, (u, v, x, y) => {
    const remolino = Math.sin(u * 14 + v * 9 + semilla) * 0.12 + (ruido(x, y, semilla) - 0.5) * 0.1;
    return mezclar(base, [255, 255, 255], Math.max(0, remolino));
  });
}
const archivoPng = (buffer, nombre) => {
  const formulario = new FormData();
  formulario.append('archivo', new Blob([buffer], { type: 'image/png' }), nombre);
  return formulario;
};

// ───────────── datos ─────────────
const TECNICOS = [
  { nombre: 'Carlos Mamani', email: 'carlos.mamani@agua.local' },
  { nombre: 'Lucía Rojas', email: 'lucia.rojas@agua.local' },
  { nombre: 'Marco Vargas', email: 'marco.vargas@agua.local' },
];

const LOCALIDADES = [
  { depto: 'Santa Cruz', municipio: 'Cotoca', comunidades: ['Villa Nueva', 'El Palmar'] },
  { depto: 'Santa Cruz', municipio: 'Warnes', comunidades: ['Las Cruces'] },
  { depto: 'Cochabamba', municipio: 'Cercado', comunidades: ['Alalay'] },
  { depto: 'Cochabamba', municipio: 'Tiquipaya', comunidades: ['Chiñata'] },
  { depto: 'La Paz', municipio: 'Copacabana', comunidades: ['Yampupata'] },
  { depto: 'Tarija', municipio: 'Villamontes', comunidades: ['Ibibobo'] },
];

const CUERPOS = [
  {
    nombre: 'Río Piraí', tipo: 'RIO', comunidad: 'Villa Nueva', latitud: -17.7421, longitud: -63.1103,
    descripcion: 'Principal río de la llanura cruceña, nace en las faldas de la cordillera.',
    articulo: 'El río Piraí abastece de agua a miles de familias y sostiene la agricultura del valle. Su cuidado depende de todos: evita arrojar basura, no laves vehículos en su cauce y reporta cualquier descarga contaminante. Un río limpio es sinónimo de comunidades sanas.',
    paleta: [[120, 180, 235], [235, 215, 190], [60, 120, 150], [70, 100, 70]],
  },
  {
    nombre: 'Laguna Alalay', tipo: 'LAGO', comunidad: 'Alalay', latitud: -17.4108, longitud: -66.1456,
    descripcion: 'Laguna urbana de Cochabamba, refugio de aves migratorias.',
    articulo: 'La laguna Alalay es un pulmón azul para la ciudad: regula el clima local y alberga decenas de especies de aves. El exceso de nutrientes y los residuos reducen su oxígeno. Monitorear su turbidez nos ayuda a actuar a tiempo.',
    paleta: [[250, 190, 150], [255, 225, 190], [85, 130, 140], [110, 90, 80]],
  },
  {
    nombre: 'Lago Titicaca', tipo: 'LAGO', comunidad: 'Yampupata', latitud: -16.2152, longitud: -69.0687,
    descripcion: 'El lago navegable más alto del mundo, compartido con Perú.',
    articulo: 'A más de 3.800 metros de altitud, el Titicaca es patrimonio natural y cultural. Las comunidades de Yampupata viven de la pesca y el turismo, por eso la calidad de sus aguas es vital para su economía y su identidad.',
    paleta: [[90, 150, 230], [200, 225, 250], [30, 90, 160], [120, 110, 100]],
  },
  {
    nombre: 'Arroyo Las Cruces', tipo: 'ARROYO', comunidad: 'Las Cruces', latitud: -17.5127, longitud: -63.1664,
    descripcion: 'Pequeño arroyo que atraviesa zonas de cultivo y ganadería.',
    articulo: 'Los arroyos son las venas del territorio: alimentan ríos mayores y mantienen humedales. En épocas de lluvia arrastran sedimentos, y por eso su turbidez cambia rápidamente. Medirla con frecuencia nos da una alerta temprana.',
    paleta: [[200, 215, 170], [240, 235, 200], [110, 130, 90], [90, 110, 60]],
  },
  {
    nombre: 'Humedal Chiñata', tipo: 'HUMEDAL', comunidad: 'Chiñata', latitud: -17.3412, longitud: -66.2988,
    descripcion: 'Humedal altoandino que filtra y almacena agua.',
    articulo: 'Los humedales funcionan como esponjas naturales: retienen agua en la lluvia y la liberan en la sequía. Proteger el humedal Chiñata es proteger las fuentes de agua de toda la microcuenca.',
    paleta: [[150, 190, 200], [215, 230, 220], [90, 140, 120], [80, 100, 80]],
  },
  {
    nombre: 'Río Pilcomayo', tipo: 'RIO', comunidad: 'Ibibobo', latitud: -21.2631, longitud: -63.4667,
    descripcion: 'Río de aguas cargadas de sedimento, de gran valor pesquero.',
    articulo: 'El Pilcomayo es uno de los ríos con mayor carga natural de sedimentos del continente. Conocer su turbidez habitual permite distinguir lo natural de lo que no lo es.',
    paleta: [[210, 170, 130], [240, 215, 175], [150, 105, 70], [120, 95, 60]],
  },
];

// Muestreos: [cuerpo, tipo, valores, hace_n_días, publicar?]
// Los NTU cubren las cinco categorías para ver todos los colores de estado.
const MUESTREOS = [
  // Salida 1 (técnicos Carlos y Lucía): Santa Cruz
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 0, ntu: 31.4, dias: 40, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 0, ntu: 24.8, dias: 25, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 1, ntu: 18.2, dias: 12, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 0, ntu: 12.9, dias: 3, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 0, caudal: [14, 2.1, 0.9], dias: 3, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 1, caudal: [13.5, 2.0, 1.1], dias: 25, publicar: true },
  { salida: 0, cuerpo: 'Arroyo Las Cruces', tecnico: 1, ntu: 6.8, dias: 12, publicar: true },
  { salida: 0, cuerpo: 'Arroyo Las Cruces', tecnico: 1, ntu: 9.4, dias: 3, publicar: true },
  // Salida 2 (Marco): Cochabamba
  { salida: 1, cuerpo: 'Laguna Alalay', tecnico: 2, ntu: 4.2, dias: 30, publicar: true },
  { salida: 1, cuerpo: 'Laguna Alalay', tecnico: 2, ntu: 2.9, dias: 15, publicar: true },
  { salida: 1, cuerpo: 'Laguna Alalay', tecnico: 2, ntu: 3.4, dias: 2, publicar: true },
  { salida: 1, cuerpo: 'Humedal Chiñata', tecnico: 2, ntu: 0.7, dias: 15, publicar: true },
  { salida: 1, cuerpo: 'Humedal Chiñata', tecnico: 2, ntu: 0.6, dias: 2, publicar: true },
  // Salida 3 (Carlos, Marco): Tarija y La Paz — Pilcomayo muy turbio, Titicaca sin publicar (queda en revisión)
  { salida: 2, cuerpo: 'Río Pilcomayo', tecnico: 0, ntu: 132.0, dias: 8, publicar: true },
  { salida: 2, cuerpo: 'Río Pilcomayo', tecnico: 2, caudal: [60, 1.8, 0.65], dias: 8, publicar: true },
  { salida: 2, cuerpo: 'Lago Titicaca', tecnico: 2, ntu: 1.8, dias: 1, publicar: false },
  { salida: 2, cuerpo: 'Lago Titicaca', tecnico: 0, caudal: [200, 12, 0.05], dias: 1, publicar: false },
  // Parámetros adicionales (sección "Investigación" del enunciado): pH, oxígeno disuelto y temperatura
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 0, parametro: ['PH', 7.4], dias: 3, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 0, parametro: ['OXIGENO_DISUELTO', 6.8], dias: 3, publicar: true },
  { salida: 0, cuerpo: 'Río Piraí', tecnico: 1, parametro: ['TEMPERATURA', 24.5], dias: 3, publicar: true },
  { salida: 1, cuerpo: 'Laguna Alalay', tecnico: 2, parametro: ['PH', 8.9], dias: 2, publicar: true },
  { salida: 1, cuerpo: 'Laguna Alalay', tecnico: 2, parametro: ['OXIGENO_DISUELTO', 3.1], dias: 2, publicar: true },
  { salida: 1, cuerpo: 'Laguna Alalay', tecnico: 2, parametro: ['TEMPERATURA', 19.2], dias: 2, publicar: true },
  { salida: 2, cuerpo: 'Lago Titicaca', tecnico: 2, parametro: ['OXIGENO_DISUELTO', 7.9], dias: 1, publicar: true },
  { salida: 2, cuerpo: 'Lago Titicaca', tecnico: 0, parametro: ['TEMPERATURA', 11.5], dias: 1, publicar: true },
];

const hoy = new Date();
const fechaIso = (diasAtras) => new Date(hoy.getTime() - diasAtras * 86_400_000).toISOString().slice(0, 10);

const SALIDAS = [
  { descripcion: 'Monitoreo trimestral de la cuenca del Piraí y arroyos de la llanura', inicio: 45, fin: 1, tecnicos: [0, 1], cuerpos: ['Río Piraí', 'Arroyo Las Cruces'] },
  { descripcion: 'Control de calidad en humedales y lagunas del valle de Cochabamba', inicio: 32, fin: 1, tecnicos: [2], cuerpos: ['Laguna Alalay', 'Humedal Chiñata'] },
  { descripcion: 'Campaña en el Chaco y el altiplano: Pilcomayo y Titicaca', inicio: 10, fin: -4, tecnicos: [0, 2], cuerpos: ['Río Pilcomayo', 'Lago Titicaca'] },
  { descripcion: 'Salida programada de seguimiento (aún sin análisis)', inicio: -5, fin: -7, tecnicos: [1], cuerpos: ['Río Piraí'] },
];

// ───────────── ejecución ─────────────
async function main() {
  console.log(`Cargando datos de demostración en ${API} …`);
  const admin = await login(ADMIN.email, ADMIN.password);

  const existentes = await http('GET', '/api/cuerpos-agua?inactivos=true', null, admin);
  if (existentes.length > 0 && !FORZAR) {
    console.log(`Ya hay ${existentes.length} cuerpos de agua: no se carga nada (usa --force para cargar igualmente).`);
    return;
  }

  // Técnicos
  const tecnicos = [];
  const usuariosActuales = await http('GET', '/api/usuarios?rol=TECNICO&inactivos=true', null, admin);
  for (const t of TECNICOS) {
    const ya = usuariosActuales.find((u) => u.email === t.email);
    const creado = ya ?? (await http('POST', '/api/usuarios', { ...t, password: CLAVE_TECNICOS, rol: 'TECNICO' }, admin));
    tecnicos.push({ ...creado, token: await login(t.email, CLAVE_TECNICOS) });
  }
  console.log(`✔ ${tecnicos.length} técnicos`);

  // Geografía
  const departamentos = await http('GET', '/api/departamentos', null, admin);
  const comunidades = new Map();
  for (const l of LOCALIDADES) {
    const depto = departamentos.find((d) => d.nombre === l.depto);
    const municipio = await http('POST', '/api/municipios', { departamentoId: depto.id, nombre: l.municipio }, admin);
    for (const nombre of l.comunidades) {
      comunidades.set(nombre, await http('POST', '/api/comunidades', { municipioId: municipio.id, nombre }, admin));
    }
  }
  console.log(`✔ ${LOCALIDADES.length} municipios y ${comunidades.size} comunidades`);

  // Cuerpos de agua con galería
  const cuerpos = new Map();
  let semilla = 1;
  for (const c of CUERPOS) {
    const creado = await http('POST', '/api/cuerpos-agua', {
      comunidadId: comunidades.get(c.comunidad).id,
      nombre: c.nombre, tipo: c.tipo, latitud: c.latitud, longitud: c.longitud,
      descripcion: c.descripcion, articulo: c.articulo,
    }, admin);
    for (let i = 0; i < 3; i++) {
      await http('POST', `/api/cuerpos-agua/${creado.id}/medios`, archivoPng(paisaje(semilla++, c.paleta), `${c.nombre}-${i}.png`), admin);
    }
    cuerpos.set(c.nombre, creado);
  }
  console.log(`✔ ${cuerpos.size} cuerpos de agua con 3 imágenes cada uno`);

  // Salidas de campo
  const salidas = [];
  for (const s of SALIDAS) {
    salidas.push(await http('POST', '/api/salidas-campo', {
      descripcion: s.descripcion,
      fechaInicio: fechaIso(s.inicio), fechaFin: fechaIso(s.fin),
      tecnicoIds: s.tecnicos.map((i) => tecnicos[i].id),
      cuerpoAguaIds: s.cuerpos.map((n) => cuerpos.get(n).id),
    }, admin));
  }
  console.log(`✔ ${salidas.length} salidas de campo`);

  // Muestreos (registrados por los técnicos), evidencias y publicación
  const registrados = [];
  for (const m of MUESTREOS) {
    const tecnico = tecnicos[m.tecnico];
    const cuerpo = cuerpos.get(m.cuerpo);
    const cuerpoBody = m.caudal
      ? { tipo: 'CAUDAL', ancho: m.caudal[0], profundidadMedia: m.caudal[1], velocidad: m.caudal[2] }
      : m.parametro
        ? { tipo: m.parametro[0], valor: m.parametro[1] }
        : { tipo: 'TURBIDEZ', ntu: m.ntu };
    const creado = await http('POST', `/api/salidas-campo/${salidas[m.salida].id}/muestreos`, {
      cuerpoAguaId: cuerpo.id, ...cuerpoBody,
      observaciones: m.caudal ? 'Medición con flotador, tramo recto de 10 m.' : 'Muestra tomada a media corriente, a 30 cm de profundidad.',
    }, tecnico.token);
    await http('POST', `/api/muestreos/${creado.id}/medios`, archivoPng(muestra(m.ntu ?? 20, semilla++), 'muestra.png'), tecnico.token);
    if (m.publicar) await http('PATCH', `/api/muestreos/${creado.id}/publicar`, null, admin);
    registrados.push({ id: creado.id, dias: m.dias });
  }
  console.log(`✔ ${registrados.length} análisis (${MUESTREOS.filter((m) => m.publicar).length} publicados, ${MUESTREOS.filter((m) => !m.publicar).length} en revisión)`);

  // El sistema fecha los muestreos "ahora"; para que el historial sea realista se reparten en el tiempo.
  try {
    const sql = registrados
      .map((r) => `UPDATE field.muestreos SET fecha = now() - interval '${r.dias} days' - interval '${(r.id.charCodeAt(0) % 9) + 1} hours', publicado_en = CASE WHEN publicado_en IS NULL THEN NULL ELSE now() - interval '${r.dias} days' END WHERE id = '${r.id}';`)
      .join(' ');
    execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-U', env.POSTGRES_USER ?? 'agua', '-d', env.POSTGRES_DB ?? 'agua'], {
      cwd: RAIZ, input: sql, stdio: ['pipe', 'ignore', 'inherit'],
    });
    console.log('✔ fechas de los análisis repartidas en los últimos 40 días');
  } catch {
    console.warn('! No se pudieron repartir las fechas (¿docker compose disponible?). El historial quedará con fecha de hoy.');
  }

  console.log('\nListo. Cuentas de demostración:');
  console.log(`  Administrador: ${ADMIN.email} / (la clave de tu .env)`);
  for (const t of TECNICOS) console.log(`  Técnico:       ${t.email} / ${CLAVE_TECNICOS}`);
}

main().catch((e) => {
  console.error('\n✘ ' + e.message);
  process.exit(1);
});
