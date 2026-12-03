import { Fragment, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, ChevronDown, ChevronRight, Download, FileBarChart, FlaskConical, Gauge, MapPinned, CheckCircle2, Clock } from 'lucide-react';
import { textoDeError } from '../../shared/api/client';
import type { ReporteComunidades } from '../../shared/api/types';
import { usePageTitle } from '../../shared/hooks/hooks';
import { formatearFecha, formatearNumero } from '../../shared/lib/format';
import { Alert, Button, Card, EmptyState, ErrorState, Field, Input, LoadingBlock, PageHeader, StatCard } from '../../shared/ui';
import { useReporteComunidades } from '../salidas/queries';

/** CSV con BOM y punto y coma: Excel en español lo abre bien, con tildes. */
export function construirCsv(reporte: ReporteComunidades): string {
  const filas: string[][] = [
    ['RESUMEN POR COMUNIDAD'],
    ['Departamento', 'Municipio', 'Comunidad', 'Turbidez', 'Caudal', 'pH, oxígeno y temperatura', 'Total', 'Publicados', 'En revisión'],
    ...reporte.comunidades.map((c) => [
      c.departamento.nombre, c.municipio.nombre, c.comunidad.nombre,
      String(c.turbidez), String(c.caudal), String(c.otros), String(c.totalMuestreos), String(c.publicados), String(c.borradores),
    ]),
    [],
    ['DETALLE POR CUERPO DE AGUA'],
    ['Departamento', 'Municipio', 'Comunidad', 'Cuerpo de agua', 'Análisis'],
    ...reporte.comunidades.flatMap((c) =>
      c.cuerposAgua.map((cuerpo) => [c.departamento.nombre, c.municipio.nombre, c.comunidad.nombre, cuerpo.nombre, String(cuerpo.totalMuestreos)]),
    ),
  ];
  // Comillas dobles escapadas; los valores que empiezan con = + - @ se neutralizan (inyección de fórmulas en Excel)
  const celda = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return filas.map((f) => f.map(celda).join(';')).join('\r\n');
}

function descargarCsv(reporte: ReporteComunidades) {
  const texto = construirCsv(reporte);
  const blob = new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reporte-analisis-por-comunidad-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportesPage() {
  usePageTitle('Reportes');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const rangoInvalido = !!desde && !!hasta && hasta < desde;
  const { data, isLoading, error, refetch } = useReporteComunidades(rangoInvalido ? undefined : desde || undefined, rangoInvalido ? undefined : hasta || undefined);
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());

  const alternar = (id: string) =>
    setAbiertas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const comunidades = data?.comunidades ?? [];
  const publicados = comunidades.reduce((s, c) => s + c.publicados, 0);
  const borradores = comunidades.reduce((s, c) => s + c.borradores, 0);
  const datosGrafico = comunidades.map((c) => ({ nombre: c.comunidad.nombre, Turbidez: c.turbidez, Caudal: c.caudal, 'pH, oxígeno y temperatura': c.otros }));

  return (
    <>
      <PageHeader
        titulo="Reportes"
        descripcion="Análisis realizados, agrupados por comunidad. Filtra por fechas para acotar el período."
        acciones={data && comunidades.length > 0 && <Button variant="secondary" icon={<Download size={17} />} onClick={() => descargarCsv(data)}>Exportar CSV</Button>}
      />

      <div className="stack-lg">
        <Card>
          <Card.Body>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <Field label="Desde" className="filter-date"><Input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></Field>
              <Field label="Hasta" className="filter-date" error={rangoInvalido ? 'No puede ser anterior a “desde”.' : null}><Input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} /></Field>
              {(desde || hasta) && <Button variant="ghost" onClick={() => { setDesde(''); setHasta(''); }}>Limpiar</Button>}
            </div>
          </Card.Body>
        </Card>

        {isLoading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState mensaje={textoDeError(error)} onReintentar={() => refetch()} />
        ) : !data || comunidades.length === 0 ? (
          <Card>
            <EmptyState icon={FileBarChart} titulo="No hay análisis en este período" descripcion={desde || hasta ? 'Prueba con otro rango de fechas.' : 'Cuando los técnicos registren análisis, el reporte aparecerá aquí.'} />
          </Card>
        ) : (
          <>
            <div className="stats-grid">
              <StatCard icon={FlaskConical} tono="primary" valor={formatearNumero(data.totalMuestreos, 0)} etiqueta="Análisis realizados" detalle={data.desde || data.hasta ? `${data.desde ? formatearFecha(data.desde) : 'inicio'} → ${data.hasta ? formatearFecha(data.hasta) : 'hoy'}` : 'Todo el historial'} />
              <StatCard icon={MapPinned} tono="info" valor={formatearNumero(comunidades.length, 0)} etiqueta="Comunidades con análisis" />
              <StatCard icon={CheckCircle2} tono="success" valor={formatearNumero(publicados, 0)} etiqueta="Publicados" />
              <StatCard icon={Clock} tono={borradores > 0 ? 'warning' : 'neutral'} valor={formatearNumero(borradores, 0)} etiqueta="En revisión" />
            </div>

            <Card>
              <Card.Header titulo="Análisis por comunidad" descripcion="Turbidez, caudal y parámetros fisicoquímicos." icon={BarChart3} />
              <Card.Body>
                <div className="chart" role="img" aria-label="Gráfico de barras de análisis por comunidad">
                  <ResponsiveContainer width="100%" height={Math.max(260, comunidades.length * 46)}>
                    <BarChart data={datosGrafico} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="nombre" width={120} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: 'var(--surface-3)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                      <Legend />
                      <Bar dataKey="Turbidez" stackId="a" fill="var(--primary-500)" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="Caudal" stackId="a" fill="var(--accent)" isAnimationActive={false} />
                      <Bar dataKey="pH, oxígeno y temperatura" stackId="a" fill="var(--estado-ligeramente-turbia)" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card.Body>
            </Card>

            <Card className="card-flush">
              <Card.Header titulo="Detalle por comunidad" descripcion="Haz clic en una fila para ver los cuerpos de agua." />
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}><span className="sr-only">Expandir</span></th>
                      <th>Comunidad</th>
                      <th>Ubicación</th>
                      <th className="col-num"><FlaskConical size={13} aria-hidden /> Turbidez</th>
                      <th className="col-num"><Gauge size={13} aria-hidden /> Caudal</th>
                      <th className="col-num" title="pH, oxígeno disuelto y temperatura">Otros</th>
                      <th className="col-num">Total</th>
                      <th className="col-num">Publicados</th>
                      <th className="col-num">En revisión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comunidades.map((c) => {
                      const abierta = abiertas.has(c.comunidad.id);
                      return (
                        <Fragment key={c.comunidad.id || c.comunidad.nombre}>
                          <tr className="row-click" onClick={() => alternar(c.comunidad.id)}>
                            <td>
                              <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-expanded={abierta} aria-label={`${abierta ? 'Ocultar' : 'Ver'} cuerpos de agua de ${c.comunidad.nombre}`} onClick={(e) => { e.stopPropagation(); alternar(c.comunidad.id); }}>
                                {abierta ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
                              </button>
                            </td>
                            <td className="cell-primary">{c.comunidad.nombre}</td>
                            <td className="muted">{c.municipio.nombre} · {c.departamento.nombre}</td>
                            <td className="col-num">{c.turbidez}</td>
                            <td className="col-num">{c.caudal}</td>
                            <td className="col-num">{c.otros}</td>
                            <td className="col-num cell-primary">{c.totalMuestreos}</td>
                            <td className="col-num">{c.publicados}</td>
                            <td className="col-num">{c.borradores}</td>
                          </tr>
                          {abierta && (
                            <tr className="row-detail">
                              <td />
                              <td colSpan={8}>
                                <ul className="detail-list">
                                  {c.cuerposAgua.map((cuerpo) => (
                                    <li key={cuerpo.id}><span>{cuerpo.nombre}</span><strong>{cuerpo.totalMuestreos} {cuerpo.totalMuestreos === 1 ? 'análisis' : 'análisis'}</strong></li>
                                  ))}
                                </ul>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
            <Alert tono="info"><span className="small">El reporte cuenta los análisis por su fecha de registro, tanto publicados como en revisión.</span></Alert>
          </>
        )}
      </div>
    </>
  );
}
