import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, LogIn, Mail, ShieldCheck, Waves, ClipboardCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../../app/layouts';
import { ThemeToggle } from '../../app/theme';
import { textoDeError } from '../../shared/api/client';
import { usePageTitle, useValidacionEnVivo } from '../../shared/hooks/hooks';
import { Alert, Button, Field, IconButton, Input } from '../../shared/ui';
import { useAuth } from './AuthContext';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  usePageTitle('Iniciar sesión');
  const { iniciarSesion } = useAuth();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const desde = (ubicacion.state as { desde?: string } | null)?.desde ?? '/panel';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const validar = () => {
    const nuevos: typeof errores = {};
    if (!email.trim()) nuevos.email = 'Ingresa tu correo electrónico.';
    else if (!EMAIL_VALIDO.test(email.trim())) nuevos.email = 'El correo no tiene un formato válido.';
    if (!password) nuevos.password = 'Ingresa tu contraseña.';
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  };
  const validarAlEnviar = useValidacionEnVivo(validar, [email, password]);

  const alEnviar = async (e: FormEvent) => {
    e.preventDefault();
    setErrorServidor(null);
    if (!validarAlEnviar()) return;

    setEnviando(true);
    try {
      await iniciarSesion(email, password);
      navegar(desde, { replace: true });
    } catch (error) {
      setErrorServidor(textoDeError(error));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login-shell">
      <aside className="login-brand">
        <Logo claro />
        <div className="login-brand-body">
          <h2>Gestión del muestreo y análisis de agua</h2>
          <ul>
            <li><Waves size={20} aria-hidden /> <span>Registro de comunidades y cuerpos de agua con su ubicación.</span></li>
            <li><ClipboardCheck size={20} aria-hidden /> <span>Salidas de campo con técnicos asignados y trazabilidad completa.</span></li>
            <li><ShieldCheck size={20} aria-hidden /> <span>Análisis revisados y publicados antes de llegar al público.</span></li>
          </ul>
        </div>
        <p className="login-brand-foot">Acceso para personal administrativo y técnico.</p>
      </aside>

      <main className="login-panel">
        <div className="login-theme"><ThemeToggle /></div>
        <form className="login-form" onSubmit={alEnviar} noValidate>
          <div className="login-logo-mobile"><Logo /></div>
          <div>
            <h1>Iniciar sesión</h1>
            <p className="muted">Ingresa con tu cuenta para continuar.</p>
          </div>

          {errorServidor && <Alert tono="danger">{errorServidor}</Alert>}

          <Field label="Correo electrónico" error={errores.email} required>
            <Input type="email" autoComplete="username" placeholder="tu@correo.com" value={email} onChange={(e) => setEmail(e.target.value)} iconoIzquierdo={<Mail size={17} />} autoFocus />
          </Field>

          <Field label="Contraseña" error={errores.password} required>
            <Input
              type={verClave ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              iconoIzquierdo={<KeyRound size={17} />}
              adornoDerecho={
                <IconButton label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} size="sm" onClick={() => setVerClave((v) => !v)}>
                  {verClave ? <EyeOff size={17} /> : <Eye size={17} />}
                </IconButton>
              }
            />
          </Field>

          <Button type="submit" size="lg" block loading={enviando} icon={<LogIn size={18} />}>
            Entrar
          </Button>
          <a href="/" className="login-back">← Volver al sitio público</a>
        </form>
      </main>
    </div>
  );
}
