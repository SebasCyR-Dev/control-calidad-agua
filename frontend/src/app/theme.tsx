import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';
import { almacen } from '../shared/hooks/hooks';
import { IconButton } from '../shared/ui';

type Tema = 'light' | 'dark';
const CLAVE = 'aquacontrol.theme';

const ThemeContext = createContext<{ tema: Tema; alternar: () => void } | null>(null);

function temaInicial(): Tema {
  const guardado = almacen.leer(CLAVE);
  if (guardado === 'light' || guardado === 'dark') return guardado;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(temaInicial);

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
  }, [tema]);

  const alternar = useCallback(() => {
    setTema((actual) => {
      const nuevo = actual === 'dark' ? 'light' : 'dark';
      almacen.guardar(CLAVE, nuevo);
      return nuevo;
    });
  }, []);

  const valor = useMemo(() => ({ tema, alternar }), [tema, alternar]);
  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}

export function ThemeToggle() {
  const { tema, alternar } = useTheme();
  return (
    <IconButton label={tema === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} onClick={alternar}>
      {tema === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  );
}
