import { Rol } from '../domain/rol';
import { ObtenerUsuariosPorIds } from './referencias';
import { HasheadorFalso, UsuariosEnMemoria } from './testing/en-memoria';
import { CrearUsuario, DarDeBajaUsuario } from './usuarios';

describe('ObtenerUsuariosPorIds', () => {
  it('devuelve solo id, nombre, rol y estado (incluye dados de baja), sin duplicados', async () => {
    const repo = new UsuariosEnMemoria();
    const crear = new CrearUsuario(repo, new HasheadorFalso());
    const a = await crear.ejecutar({ nombre: 'Ana', email: 'a@m.com', password: 'clave-larga-1', rol: Rol.TECNICO });
    const b = await crear.ejecutar({ nombre: 'Beto', email: 'b@m.com', password: 'clave-larga-1', rol: Rol.TECNICO });
    await new DarDeBajaUsuario(repo).ejecutar(b.id, 'admin');

    const r = await new ObtenerUsuariosPorIds(repo).ejecutar([a.id, b.id, a.id, 'no-existe']);

    expect(r).toHaveLength(2);
    expect(r.find((u) => u.id === b.id)?.activo).toBe(false);
    for (const u of r) {
      expect(Object.keys(u).sort()).toEqual(['activo', 'id', 'nombre', 'rol']);
    }
  });
});
