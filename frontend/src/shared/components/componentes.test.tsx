import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useValidacionEnVivo } from '../hooks/hooks';
import { Field, Input, Modal, MultiSelect } from '../ui';
import { EscalaTurbidez, EstadoBadge } from './Estado';
import { ResultadoView } from './Resultado';

describe('EstadoBadge', () => {
  it('muestra la etiqueta y la explicación del estado', () => {
    render(<EstadoBadge estado="TURBIA" />);
    const insignia = screen.getByText('Turbia');
    expect(insignia.closest('.badge')).toHaveAttribute('title', expect.stringContaining('No se recomienda'));
  });

  it('distingue "sin datos" de "no disponible"', () => {
    render(
      <>
        <EstadoBadge estado="SIN_DATOS" />
        <EstadoBadge estado="NO_DISPONIBLE" />
      </>,
    );
    expect(screen.getByText('Sin datos')).toBeInTheDocument();
    expect(screen.getByText('No disponible')).toBeInTheDocument();
  });
});

describe('EscalaTurbidez', () => {
  it('muestra las cinco categorías con su rango', () => {
    render(<EscalaTurbidez />);
    for (const etiqueta of ['Muy clara', 'Clara', 'Ligeramente turbia', 'Turbia', 'Muy turbia']) {
      expect(screen.getAllByText(etiqueta).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('10 – 50 NTU')).toBeInTheDocument();
  });

  it('solo dibuja el marcador cuando hay una medición', () => {
    const { container, rerender } = render(<EscalaTurbidez />);
    expect(container.querySelector('.scale-marker')).toBeNull();
    rerender(<EscalaTurbidez ntu={12} clasificacion="TURBIA" />);
    expect(container.querySelector('.scale-marker')).not.toBeNull();
  });
});

describe('ResultadoView', () => {
  it('turbidez: valor en NTU y su clasificación', () => {
    render(<ResultadoView resultado={{ tipo: 'TURBIDEZ', ntu: 12.5, clasificacion: 'TURBIA' }} />);
    expect(screen.getByText(/12,5/)).toBeInTheDocument();
    expect(screen.getByText('Turbia')).toBeInTheDocument();
  });

  it('caudal: Q y el detalle del cálculo', () => {
    render(<ResultadoView resultado={{ tipo: 'CAUDAL', ancho: 5, profundidadMedia: 1.5, velocidad: 0.8, area: 7.5, caudal: 6 }} />);
    expect(screen.getByText(/6/)).toBeInTheDocument();
    expect(screen.getByText(/Área 7,5 m²/)).toBeInTheDocument();
  });

  it('pH: valor y valoración', () => {
    render(<ResultadoView resultado={{ tipo: 'PH', valor: 7.2, clasificacion: 'ADECUADA' }} />);
    expect(screen.getByText(/7,2/)).toBeInTheDocument();
    expect(screen.getByText('Adecuada')).toBeInTheDocument();
  });

  it('oxígeno disuelto: unidad mg/L y valoración', () => {
    render(<ResultadoView resultado={{ tipo: 'OXIGENO_DISUELTO', valor: 1.5, clasificacion: 'CRITICO' }} />);
    expect(screen.getByText('mg/L')).toBeInTheDocument();
    expect(screen.getByText('Crítico')).toBeInTheDocument();
  });

  it('temperatura: solo el valor en °C, sin insignia de valoración', () => {
    const { container } = render(<ResultadoView resultado={{ tipo: 'TEMPERATURA', valor: 18.5 }} />);
    expect(screen.getByText('°C')).toBeInTheDocument();
    expect(container.querySelector('.badge')).toBeNull();
  });
});

describe('Field (accesibilidad)', () => {
  it('enlaza la etiqueta con el control y marca el error', () => {
    render(
      <Field label="Correo" error="Formato inválido" required>
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText(/Correo/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    expect(screen.getByRole('alert')).toHaveTextContent('Formato inválido');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('muestra la ayuda solo cuando no hay error', () => {
    const { rerender } = render(
      <Field label="Clave" hint="Mínimo 8 caracteres">
        <Input />
      </Field>,
    );
    expect(screen.getByText('Mínimo 8 caracteres')).toBeInTheDocument();
    rerender(
      <Field label="Clave" hint="Mínimo 8 caracteres" error="Muy corta">
        <Input />
      </Field>,
    );
    expect(screen.queryByText('Mínimo 8 caracteres')).toBeNull();
  });
});

describe('Modal', () => {
  it('no renderiza nada si está cerrado', () => {
    render(<Modal abierto={false} onCerrar={() => {}} titulo="Hola">contenido</Modal>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('se cierra con Escape y con el botón, salvo que esté bloqueado', async () => {
    const usuario = userEvent.setup();
    const onCerrar = vi.fn();
    const { rerender } = render(<Modal abierto onCerrar={onCerrar} titulo="Editar">contenido</Modal>);
    expect(screen.getByRole('dialog', { name: 'Editar' })).toBeInTheDocument();

    await usuario.keyboard('{Escape}');
    expect(onCerrar).toHaveBeenCalledTimes(1);
    await usuario.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onCerrar).toHaveBeenCalledTimes(2);

    rerender(<Modal abierto onCerrar={onCerrar} titulo="Editar" bloqueado>contenido</Modal>);
    await usuario.keyboard('{Escape}');
    expect(onCerrar).toHaveBeenCalledTimes(2); // bloqueado: no se cierra mientras se guarda
  });

  it('pone el foco dentro del diálogo al abrir', () => {
    render(<Modal abierto onCerrar={() => {}} titulo="Nuevo"><input aria-label="Nombre" /></Modal>);
    expect(screen.getByLabelText('Nombre')).toHaveFocus();
  });
});

describe('MultiSelect', () => {
  const opciones = [
    { valor: 'a', etiqueta: 'Río Piraí', grupo: 'Santa Cruz' },
    { valor: 'b', etiqueta: 'Laguna Alalay', grupo: 'Cochabamba' },
    { valor: 'c', etiqueta: 'Arroyo Seco', grupo: 'Santa Cruz' },
  ];

  function Prueba() {
    const [sel, setSel] = useState<string[]>([]);
    return <MultiSelect opciones={opciones} seleccionados={sel} onCambiar={setSel} etiquetaAria="Cuerpos" />;
  }

  it('busca sin importar tildes ni mayúsculas', async () => {
    const usuario = userEvent.setup();
    render(<Prueba />);
    await usuario.type(screen.getByRole('textbox', { name: /Buscar en Cuerpos/ }), 'rio pirai');
    expect(screen.getByText('Río Piraí')).toBeInTheDocument();
    expect(screen.queryByText('Laguna Alalay')).toBeNull();
  });

  it('cuenta lo seleccionado y permite limpiar', async () => {
    const usuario = userEvent.setup();
    render(<Prueba />);
    await usuario.click(screen.getByLabelText(/Río Piraí/));
    await usuario.click(screen.getByLabelText(/Laguna Alalay/));
    expect(screen.getByText('2 seleccionados')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(screen.getByText('0 seleccionados')).toBeInTheDocument();
  });

  it('muestra los encabezados de grupo', () => {
    render(<Prueba />);
    const lista = screen.getByRole('group', { name: 'Cuerpos' });
    expect(within(lista).getByText('Santa Cruz')).toBeInTheDocument();
    expect(within(lista).getByText('Cochabamba')).toBeInTheDocument();
  });
});

describe('useValidacionEnVivo', () => {
  function Formulario() {
    const [correo, setCorreo] = useState('');
    const [error, setError] = useState<string | null>(null);
    const validar = () => {
      const valido = correo.includes('@');
      setError(valido ? null : 'Correo inválido');
      return valido;
    };
    const validarAlEnviar = useValidacionEnVivo(validar, [correo]);
    return (
      <form onSubmit={(e) => { e.preventDefault(); validarAlEnviar(); }}>
        <input aria-label="correo" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        {error && <span role="alert">{error}</span>}
        <button type="submit">Enviar</button>
      </form>
    );
  }

  it('no molesta antes del primer envío', async () => {
    const usuario = userEvent.setup();
    render(<Formulario />);
    await usuario.type(screen.getByLabelText('correo'), 'abc');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tras el primer envío valida en cada cambio y el error desaparece al corregir', async () => {
    const usuario = userEvent.setup();
    render(<Formulario />);
    await usuario.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Correo inválido');
    await usuario.type(screen.getByLabelText('correo'), 'a@b.co');
    expect(screen.queryByRole('alert')).toBeNull(); // sin volver a enviar
  });
});
