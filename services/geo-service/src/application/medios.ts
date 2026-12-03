import { NoEncontradoError } from '../domain/errores';
import { clasificarMedio, Medio } from '../domain/medio';
import { AlmacenArchivos, CuerpoAguaRepositorio, MedioRepositorio } from '../domain/puertos';

export interface ArchivoSubido {
  /** Ruta local temporal donde la capa HTTP dejó el archivo recibido. */
  rutaTemporal: string;
  mimetype: string;
  tamano: number;
}

export class AgregarMedio {
  constructor(
    private readonly cuerpos: CuerpoAguaRepositorio,
    private readonly medios: MedioRepositorio,
    private readonly almacen: AlmacenArchivos,
  ) {}

  async ejecutar(cuerpoAguaId: string, archivo: ArchivoSubido): Promise<Medio> {
    if (!(await this.cuerpos.buscarPorId(cuerpoAguaId))) {
      throw new NoEncontradoError('Cuerpo de agua no encontrado');
    }
    const { tipo, extension } = clasificarMedio(archivo.mimetype, archivo.tamano);

    const url = await this.almacen.guardar({ rutaTemporal: archivo.rutaTemporal, extension });
    try {
      const medio = Medio.crear(cuerpoAguaId, tipo, url);
      await this.medios.guardar(medio);
      return medio;
    } catch (error) {
      await this.almacen.eliminar(url); // no dejar archivos huérfanos
      throw error;
    }
  }
}

export class EliminarMedio {
  constructor(
    private readonly medios: MedioRepositorio,
    private readonly almacen: AlmacenArchivos,
  ) {}

  async ejecutar(cuerpoAguaId: string, medioId: string): Promise<void> {
    const medio = await this.medios.buscarPorId(medioId);
    if (!medio || medio.cuerpoAguaId !== cuerpoAguaId) {
      throw new NoEncontradoError('Archivo no encontrado');
    }
    await this.medios.eliminar(medioId);
    await this.almacen.eliminar(medio.url);
  }
}
