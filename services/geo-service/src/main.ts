import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { directorioMedios } from './infrastructure/config';
import { PREFIJO_URL_MEDIOS } from './infrastructure/storage/almacen-disco';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  // Sirve las imágenes/videos subidos. nosniff evita que el navegador reinterprete el contenido.
  app.useStaticAssets(directorioMedios(), {
    prefix: PREFIJO_URL_MEDIOS,
    maxAge: '7d',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  });

  await app.listen(process.env.PORT ?? 3002, '0.0.0.0');
}
bootstrap();
