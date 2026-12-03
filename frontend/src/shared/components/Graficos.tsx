import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Clasificacion, RegistroHistorial } from '../api/types';
import { clasificarNtu, ESTADOS } from '../lib/domain';
import { formatearFecha, formatearNumero, aFecha } from '../lib/format';

const BANDAS: { clase: Clasificacion; desde: number; hasta: number }[] = [
  { clase: 'MUY_CLARA', desde: 0, hasta: 1 },
  { clase: 'CLARA', desde: 1, hasta: 5 },
  { clase: 'LIGERAMENTE_TURBIA', desde: 5, hasta: 10 },
  { clase: 'TURBIA', desde: 10, hasta: 50 },
  { clase: 'MUY_TURBIA', desde: 50, hasta: Infinity },
];

interface Punto {
  fecha: string;
  etiqueta: string;
  ntu: number;
}

function PuntoColoreado(props: { cx?: number; cy?: number; payload?: Punto }) {
  const { cx, cy, payload } = props;
  if (cx === undefined || cy === undefined || !payload) return null;
  return <circle cx={cx} cy={cy} r={5} fill={ESTADOS[clasificarNtu(payload.ntu)].color} stroke="var(--surface)" strokeWidth={2} />;
}

function Sugerencia({ active, payload }: { active?: boolean; payload?: { payload: Punto }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const clase = clasificarNtu(p.ntu);
  return (
    <div className="chart-tooltip">
      <strong>{formatearNumero(p.ntu)} NTU</strong>
      <span style={{ color: ESTADOS[clase].color }}>{ESTADOS[clase].etiqueta}</span>
      <span className="muted small">{formatearFecha(p.fecha)}</span>
    </div>
  );
}

/** Evolución de la turbidez en el tiempo, con las franjas de calidad de fondo. */
export function GraficoTurbidez({ historial }: { historial: RegistroHistorial[] }) {
  const datos: Punto[] = historial
    .flatMap((r) => (r.resultado.tipo === 'TURBIDEZ' ? [{ fecha: r.fecha, ntu: r.resultado.ntu }] : []))
    .sort((a, b) => aFecha(a.fecha).getTime() - aFecha(b.fecha).getTime())
    .map((p) => ({ ...p, etiqueta: formatearFecha(p.fecha) }));

  if (datos.length === 0) return null;
  const maximo = Math.max(12, ...datos.map((d) => d.ntu)) * 1.15;

  return (
    <div className="chart" role="img" aria-label={`Gráfico de turbidez con ${datos.length} mediciones`}>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={datos} margin={{ top: 12, right: 16, bottom: 4, left: -8 }}>
          {BANDAS.map((b) => (
            <ReferenceArea key={b.clase} y1={b.desde} y2={Math.min(b.hasta, maximo)} fill={ESTADOS[b.clase].color} fillOpacity={0.1} ifOverflow="hidden" />
          ))}
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="etiqueta" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} tickLine={false} axisLine={{ stroke: 'var(--border)' }} minTickGap={24} />
          <YAxis domain={[0, maximo]} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} width={44} unit="" tickFormatter={(v: number) => formatearNumero(v, 0)} />
          <Tooltip content={<Sugerencia />} cursor={{ stroke: 'var(--primary-400)', strokeDasharray: 4 }} />
          <Area type="monotone" dataKey="ntu" stroke="var(--primary)" strokeWidth={2.5} fill="var(--primary)" fillOpacity={0.12} dot={<PuntoColoreado />} activeDot={{ r: 7 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
      <p className="chart-caption muted small">NTU por fecha de análisis · las franjas de color indican la calidad (muy clara → muy turbia).</p>
    </div>
  );
}
