import { useMemo, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Power, PowerOff, Search, ShieldCheck, Users, Wrench } from 'lucide-react';
import { textoDeError } from '../../shared/api/client';
import type { Rol, Usuario } from '../../shared/api/types';
import { useDebouncedValue, usePageTitle, useValidacionEnVivo } from '../../shared/hooks/hooks';
import { ROLES } from '../../shared/lib/domain';
import { formatearFecha, normalizar } from '../../shared/lib/format';
import { Alert, Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, FilterSelect, IconButton, Input, LoadingBlock, Modal, PageHeader, Select, useToast } from '../../shared/ui';
import { useAuth } from '../auth/AuthContext';
import { useCrearUsuario, useDarDeBajaUsuario, useEditarUsuario, useUsuarios } from './queries';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FormularioUsuario({ usuario, onCerrar }: { usuario: Usuario | null; onCerrar: () => void }) {
  const toast = useToast();
  const crear = useCrearUsuario();
  const editar = useEditarUsuario();
  const editando = !!usuario;

  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [email, setEmail] = useState(usuario?.email ?? '');
  const [rol, setRol] = useState<Rol>(usuario?.rol ?? 'TECNICO');
  const [password, setPassword] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const guardando = crear.isPending || editar.isPending;

  const validar = () => {
    const e: Record<string, string> = {};
    if (!nombre.trim()) e.nombre = 'Escribe el nombre completo.';
    if (!EMAIL_VALIDO.test(email.trim())) e.email = 'Ingresa un correo válido.';
    if (!editando && password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (editando && password && password.length < 8) e.password = 'La nueva contraseña debe tener al menos 8 caracteres.';
    if (password.length > 72) e.password = 'Máximo 72 caracteres.';
    setErrores(e);
    return Object.keys(e).length === 0;
  };
  const validarAlEnviar = useValidacionEnVivo(validar, [nombre, email, password]);

  const alEnviar = (ev: FormEvent) => {
    ev.preventDefault();
    setErrorServidor(null);
    if (!validarAlEnviar()) return;

    const opciones = {
      onSuccess: () => {
        toast.exito(editando ? 'Usuario actualizado.' : 'Usuario creado.');
        onCerrar();
      },
      onError: (err: unknown) => setErrorServidor(textoDeError(err)),
    };
    if (usuario) editar.mutate({ id: usuario.id, nombre: nombre.trim(), email: email.trim(), rol, ...(password ? { password } : {}) }, opciones);
    else crear.mutate({ nombre: nombre.trim(), email: email.trim(), password, rol }, opciones);
  };

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={editando ? 'Editar usuario' : 'Nuevo usuario'}
      bloqueado={guardando}
      pie={
        <>
          <Button variant="secondary" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
          <Button type="submit" form="form-usuario" loading={guardando}>{editando ? 'Guardar' : 'Crear usuario'}</Button>
        </>
      }
    >
      <form id="form-usuario" className="stack" onSubmit={alEnviar} noValidate>
        {errorServidor && <Alert tono="danger">{errorServidor}</Alert>}
        <Field label="Nombre completo" required error={errores.nombre}>
          <Input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={100} autoFocus />
        </Field>
        <Field label="Correo electrónico" required error={errores.email}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
        </Field>
        <Field label="Rol" required hint={rol === 'ADMIN' ? 'Gestiona usuarios, localidades, salidas y publica los análisis.' : 'Registra análisis en las salidas a las que fue asignado.'}>
          <Select value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
            <option value="TECNICO">{ROLES.TECNICO}</option>
            <option value="ADMIN">{ROLES.ADMIN}</option>
          </Select>
        </Field>
        <Field label={editando ? 'Nueva contraseña' : 'Contraseña'} required={!editando} error={errores.password} hint={editando ? 'Déjala vacía para conservar la actual.' : 'Mínimo 8 caracteres.'}>
          <Input
            type={verClave ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            adornoDerecho={
              <IconButton label={verClave ? 'Ocultar' : 'Mostrar'} size="sm" onClick={() => setVerClave((v) => !v)}>
                {verClave ? <EyeOff size={16} /> : <Eye size={16} />}
              </IconButton>
            }
          />
        </Field>
      </form>
    </Modal>
  );
}

export default function UsuariosPage() {
  usePageTitle('Usuarios');
  const toast = useToast();
  const { usuario: yo } = useAuth();
  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState<Rol | ''>('');
  const [inactivos, setInactivos] = useState(false);
  const busqueda = useDebouncedValue(texto, 200);

  const { data, isLoading, error, refetch } = useUsuarios({ rol: rol || undefined, inactivos });
  const darDeBaja = useDarDeBajaUsuario();
  const editar = useEditarUsuario();
  const [formulario, setFormulario] = useState<{ usuario: Usuario | null } | null>(null);
  const [aBaja, setABaja] = useState<Usuario | null>(null);

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda);
    return (data ?? []).filter((u) => !q || normalizar(`${u.nombre} ${u.email}`).includes(q));
  }, [data, busqueda]);

  const confirmarBaja = () =>
    aBaja &&
    darDeBaja.mutate(aBaja.id, {
      onSuccess: () => {
        toast.exito(`${aBaja.nombre} fue dado de baja y ya no puede iniciar sesión.`);
        setABaja(null);
      },
      onError: (e) => {
        toast.error(textoDeError(e));
        setABaja(null);
      },
    });

  const reactivar = (u: Usuario) =>
    editar.mutate({ id: u.id, activo: true }, { onSuccess: () => toast.exito(`${u.nombre} fue reactivado.`), onError: (e) => toast.error(textoDeError(e)) });

  return (
    <>
      <PageHeader
        titulo="Usuarios"
        descripcion="Administradores y técnicos del sistema. Los usuarios dados de baja no pueden iniciar sesión pero se conserva su historial."
        acciones={<Button icon={<Plus size={17} />} onClick={() => setFormulario({ usuario: null })}>Nuevo usuario</Button>}
      />

      <Card className="card-flush">
        <div className="toolbar" role="search">
          <Input className="search" type="search" iconoIzquierdo={<Search size={17} />} placeholder="Buscar por nombre o correo…" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar usuario" />
          <FilterSelect aria-label="Rol" value={rol} onChange={(e) => setRol(e.target.value as Rol | '')} placeholder="Todos los roles">
            <option value="ADMIN">{ROLES.ADMIN}</option>
            <option value="TECNICO">{ROLES.TECNICO}</option>
          </FilterSelect>
          <label className="check-inline">
            <input type="checkbox" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} />
            Mostrar dados de baja
          </label>
        </div>

        {isLoading ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorState mensaje={textoDeError(error)} onReintentar={() => refetch()} />
        ) : filtrados.length === 0 ? (
          <EmptyState icon={Users} titulo="Sin usuarios" descripcion="Ningún usuario coincide con los filtros." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Creado</th><th className="col-actions"><span className="sr-only">Acciones</span></th></tr>
              </thead>
              <tbody>
                {filtrados.map((u) => (
                  <tr key={u.id} className={u.activo ? undefined : 'table-row-muted'}>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <Avatar nombre={u.nombre} />
                        <div>
                          <div className="cell-primary">{u.nombre} {u.id === yo?.id && <Badge tono="primary">Tú</Badge>}</div>
                          <div className="cell-secondary">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.rol === 'ADMIN' ? <Badge tono="primary" icon={ShieldCheck}>{ROLES.ADMIN}</Badge> : <Badge tono="neutral" icon={Wrench}>{ROLES.TECNICO}</Badge>}</td>
                    <td>{u.activo ? <Badge tono="success">Activo</Badge> : <Badge tono="neutral">De baja</Badge>}</td>
                    <td className="muted nowrap">{formatearFecha(u.createdAt)}</td>
                    <td className="col-actions">
                      <IconButton label={`Editar ${u.nombre}`} size="sm" onClick={() => setFormulario({ usuario: u })}><Pencil size={16} /></IconButton>
                      {u.activo ? (
                        <IconButton label={u.id === yo?.id ? 'No puedes darte de baja a ti mismo' : `Dar de baja a ${u.nombre}`} size="sm" disabled={u.id === yo?.id} onClick={() => setABaja(u)}><PowerOff size={16} /></IconButton>
                      ) : (
                        <IconButton label={`Reactivar a ${u.nombre}`} size="sm" onClick={() => reactivar(u)}><Power size={16} /></IconButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {formulario && <FormularioUsuario key={formulario.usuario?.id ?? 'nuevo'} usuario={formulario.usuario} onCerrar={() => setFormulario(null)} />}

      <ConfirmDialog
        abierto={!!aBaja}
        titulo="Dar de baja al usuario"
        peligroso
        confirmar="Dar de baja"
        cargando={darDeBaja.isPending}
        mensaje={<><strong>{aBaja?.nombre}</strong> ya no podrá iniciar sesión. Se conserva su historial (análisis y salidas) y podrás reactivarlo cuando quieras.</>}
        onCancelar={() => setABaja(null)}
        onConfirmar={confirmarBaja}
      />
    </>
  );
}
