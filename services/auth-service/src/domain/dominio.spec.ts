import { ValidacionError } from './errores';
import { normalizarEmail, normalizarNombre, validarPassword } from './reglas';
import { Rol } from './rol';
import { Usuario } from './usuario';

const nuevo = (extra: Partial<Parameters<typeof Usuario.crear>[0]> = {}) =>
  Usuario.crear({ nombre: ' Ana ', email: ' ANA@Mail.com ', passwordHash: 'h', rol: Rol.TECNICO, ...extra });

describe('reglas', () => {
  it('normalizarEmail recorta y pasa a minúsculas', () => {
    expect(normalizarEmail('  Ana@MAIL.com ')).toBe('ana@mail.com');
  });

  it.each(['', 'sin-arroba', 'a@b', 'a b@c.com', 'x'.repeat(250) + '@mail.com'])(
    'normalizarEmail rechaza %p',
    (email) => expect(() => normalizarEmail(email)).toThrow(ValidacionError),
  );

  it('normalizarNombre rechaza vacío y demasiado largo', () => {
    expect(normalizarNombre('  Luis ')).toBe('Luis');
    expect(() => normalizarNombre('  ')).toThrow(ValidacionError);
    expect(() => normalizarNombre('x'.repeat(101))).toThrow(ValidacionError);
  });

  it('validarPassword exige entre 8 y 72 caracteres', () => {
    expect(() => validarPassword('12345678')).not.toThrow();
    expect(() => validarPassword('1234567')).toThrow(ValidacionError);
    expect(() => validarPassword('x'.repeat(73))).toThrow(ValidacionError);
  });
});

describe('Usuario', () => {
  it('se crea activo, con correo y nombre normalizados', () => {
    const u = nuevo();
    expect(u.email).toBe('ana@mail.com');
    expect(u.nombre).toBe('Ana');
    expect(u.activo).toBe(true);
    expect(u.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('rechaza un rol desconocido', () => {
    expect(() => nuevo({ rol: 'JEFE' as Rol })).toThrow(ValidacionError);
  });

  it('editar es inmutable y conserva lo que no se envía', () => {
    const u = nuevo();
    const e = u.editar({ nombre: 'Ana María' });
    expect(e.nombre).toBe('Ana María');
    expect(e.email).toBe(u.email);
    expect(u.nombre).toBe('Ana');
  });

  it('darDeBaja desactiva sin alterar la original', () => {
    const u = nuevo();
    expect(u.darDeBaja().activo).toBe(false);
    expect(u.activo).toBe(true);
  });

  it('esAdminActivo y seraAdminActivoCon', () => {
    const admin = nuevo({ rol: Rol.ADMIN });
    expect(admin.esAdminActivo).toBe(true);
    expect(admin.seraAdminActivoCon({})).toBe(true);
    expect(admin.seraAdminActivoCon({ rol: Rol.TECNICO })).toBe(false);
    expect(admin.seraAdminActivoCon({ activo: false })).toBe(false);
    expect(nuevo().esAdminActivo).toBe(false);
  });
});
