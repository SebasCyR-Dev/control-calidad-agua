import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ListarCuerposAguaPublicos, ObtenerCuerpoAguaPublico } from './application/publico';
import { CatalogoGeograficoPublico, ResultadosPublicos } from './domain/puertos';
import { FieldPublicoHttp, GeoPublicoHttp } from './infrastructure/clients/http-publico';
import { GeoConCache } from './infrastructure/clients/geo-con-cache';
import { urlsServicios } from './infrastructure/config';
import { ErrorDeDominioFilter } from './infrastructure/http/error-de-dominio.filter';
import { PublicoController } from './infrastructure/http/publico.controller';

/**
 * Raíz de composición: los casos de uso son clases puras; aquí se les conectan los adaptadores.
 * El adaptador de geo se envuelve con el decorador de caché.
 */
@Module({
  controllers: [PublicoController],
  providers: [
    {
      provide: CatalogoGeograficoPublico,
      useFactory: () => new GeoConCache(new GeoPublicoHttp(urlsServicios().geo)),
    },
    { provide: ResultadosPublicos, useFactory: () => new FieldPublicoHttp(urlsServicios().field) },
    {
      provide: ListarCuerposAguaPublicos,
      useFactory: (geo: CatalogoGeograficoPublico, resultados: ResultadosPublicos) =>
        new ListarCuerposAguaPublicos(geo, resultados),
      inject: [CatalogoGeograficoPublico, ResultadosPublicos],
    },
    {
      provide: ObtenerCuerpoAguaPublico,
      useFactory: (geo: CatalogoGeograficoPublico, resultados: ResultadosPublicos) =>
        new ObtenerCuerpoAguaPublico(geo, resultados),
      inject: [CatalogoGeograficoPublico, ResultadosPublicos],
    },
    { provide: APP_FILTER, useClass: ErrorDeDominioFilter },
  ],
})
export class GatewayModule {}
