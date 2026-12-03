import { useCallback, useEffect, useState } from 'react';

/** Devuelve `valor` con retraso: útil para no consultar en cada tecla. */
export function useDebouncedValue<T>(valor: T, retrasoMs = 250): T {
  const [debounced, setDebounced] = useState(valor);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(valor), retrasoMs);
    return () => clearTimeout(id);
  }, [valor, retrasoMs]);
  return debounced;
}

/** Título de la pestaña del navegador. */
export function usePageTitle(titulo: string) {
  useEffect(() => {
    const anterior = document.title;
    document.title = `${titulo} · AquaControl`;
    return () => {
      document.title = anterior;
    };
  }, [titulo]);
}

/** Estado abierto/cerrado para modales, menús, etc. */
export function useDisclosure(inicial = false) {
  const [abierto, setAbierto] = useState(inicial);
  const abrir = useCallback(() => setAbierto(true), []);
  const cerrar = useCallback(() => setAbierto(false), []);
  const alternar = useCallback(() => setAbierto((a) => !a), []);
  return { abierto, abrir, cerrar, alternar };
}

/**
 * Validación de formularios "al estilo profesional": no molesta mientras se escribe por primera vez,
 * pero tras el primer intento de envío vuelve a validar en cada cambio, para que los errores
 * desaparezcan en cuanto el usuario los corrige.
 * `validar` debe leer el estado actual y devolver true si todo es válido.
 */
export function useValidacionEnVivo(validar: () => boolean, dependencias: unknown[]) {
  const [activa, setActiva] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (activa) validar();
  }, [activa, ...dependencias]);
  return () => {
    setActiva(true);
    return validar();
  };
}

/** Persistencia en localStorage tolerante a fallos (modo privado, cuota, etc.). */
export const almacen = {
  leer(clave: string): string | null {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  },
  guardar(clave: string, valor: string) {
    try {
      localStorage.setItem(clave, valor);
    } catch {
      /* sin persistencia: la app sigue funcionando */
    }
  },
  borrar(clave: string) {
    try {
      localStorage.removeItem(clave);
    } catch {
      /* igual */
    }
  },
};
