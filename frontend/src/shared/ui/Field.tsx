import {
  createContext,
  useContext,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import clsx from 'clsx';

/**
 * Patrón: componente compuesto + contexto.
 * <Field> genera el id y los textos de ayuda/error; <Input>, <Select> y <Textarea> los toman del contexto,
 * así cada control queda correctamente enlazado a su etiqueta (accesibilidad) sin repetir ids a mano.
 */
interface ContextoCampo {
  id: string;
  describedBy?: string;
  invalido: boolean;
  requerido: boolean;
}
const CampoContext = createContext<ContextoCampo | null>(null);
const useCampo = () => useContext(CampoContext);

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, error, required, children, className }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <CampoContext.Provider
      value={{ id, describedBy: [errorId, hintId].filter(Boolean).join(' ') || undefined, invalido: !!error, requerido: !!required }}
    >
      <div className={clsx('field', className)}>
        <label htmlFor={id} className="field-label">
          {label}
          {required && <span className="field-required" aria-hidden> *</span>}
        </label>
        {children}
        {hint && !error && (
          <span id={hintId} className="field-hint">
            {hint}
          </span>
        )}
        {error && (
          <span id={errorId} className="field-error" role="alert">
            {error}
          </span>
        )}
      </div>
    </CampoContext.Provider>
  );
}

function propsDeCampo(campo: ContextoCampo | null) {
  return campo
    ? { id: campo.id, 'aria-describedby': campo.describedBy, 'aria-invalid': campo.invalido || undefined, required: campo.requerido }
    : {};
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  iconoIzquierdo?: ReactNode;
  adornoDerecho?: ReactNode;
}

export function Input({ className, iconoIzquierdo, adornoDerecho, ...rest }: InputProps) {
  const campo = useCampo();
  const input = <input className={clsx('input', iconoIzquierdo && 'has-icon-left', adornoDerecho && 'has-addon-right', className)} {...propsDeCampo(campo)} {...rest} />;
  if (!iconoIzquierdo && !adornoDerecho) return input;
  return (
    <div className="input-wrap">
      {iconoIzquierdo && <span className="input-icon" aria-hidden>{iconoIzquierdo}</span>}
      {input}
      {adornoDerecho && <span className="input-addon">{adornoDerecho}</span>}
    </div>
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const campo = useCampo();
  return <textarea className={clsx('input textarea', className)} {...propsDeCampo(campo)} {...rest} />;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  placeholder?: string;
}

export function Select({ className, placeholder, children, ...rest }: SelectProps) {
  const campo = useCampo();
  return (
    <select className={clsx('input select', className)} {...propsDeCampo(campo)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {children}
    </select>
  );
}

/** Select sin etiqueta visible (barras de filtros): requiere `aria-label`. */
export function FilterSelect(props: SelectProps & { 'aria-label': string }) {
  return <Select {...props} className={clsx('filter-select', props.className)} />;
}
