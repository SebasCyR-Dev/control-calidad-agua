import { describe, expect, it } from 'vitest';
import type { ReporteComunidades } from '../../shared/api/types';
import { construirCsv } from './ReportesPage';

const reporte: ReporteComunidades = {
  desde: null,
  hasta: null,
  totalMuestreos: 6,
  comunidades: [
    {
      comunidad: { id: 'c1', nombre: 'Villa "Nueva"' },
      municipio: { id: 'm1', nombre: 'Cotoca' },
      departamento: { id: 'd1', nombre: 'Santa Cruz' },
      totalMuestreos: 6, turbidez: 3, caudal: 1, otros: 2, publicados: 5, borradores: 1,
      cuerposAgua: [{ id: 'x', nombre: '=HYPERLINK("http://malo")', totalMuestreos: 6 }],
    },
  ],
};

describe('construirCsv', () => {
  const csv = construirCsv(reporte);
  const lineas = csv.split('\r\n');

  it('incluye resumen por comunidad con las columnas de todos los tipos de análisis', () => {
    expect(lineas[1]).toContain('"pH, oxígeno y temperatura"');
    expect(lineas[2]).toBe('"Santa Cruz";"Cotoca";"Villa ""Nueva""";"3";"1";"2";"6";"5";"1"');
  });

  it('escapa las comillas dobles', () => {
    expect(csv).toContain('"Villa ""Nueva"""');
  });

  it('neutraliza valores que empiezan con = + - @ (inyección de fórmulas en Excel)', () => {
    expect(csv).not.toMatch(/;"=HYPERLINK/);
    expect(csv).toContain(`"'=HYPERLINK`);
  });

  it('usa punto y coma y saltos de línea CRLF (Excel en español)', () => {
    expect(lineas.length).toBeGreaterThan(4);
    expect(lineas[2].split(';').length).toBe(9);
  });
});
