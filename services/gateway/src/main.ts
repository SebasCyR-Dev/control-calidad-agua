import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { requerirEntorno, urlsServicios } from './infrastructure/config';
import { crearProxies } from './infrastructure/proxy/proxies';
import { limitarLogin, limitarPublico } from './infrastructure/security/limites';
import { autenticarJwt, quitarCabecerasInternas } from './infrastructure/security/middlewares';

async function bootstrap() {
  const jwt = new JwtService({ secret: requerirEntorno('JWT_SECRET') });

  // bodyParser desactivado: el gateway reenvía los cuerpos (JSON y subidas multipart) tal cual a los servicios.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  app.set('trust proxy', 1); // detrás de Caddy: la IP real viene en X-Forwarded-For
  app.disable('x-powered-by');

  // El orden importa: cabeceras de seguridad → límites → limpieza → JWT → proxies.
  app.use(helmet());
  app.use('/api/auth/login', limitarLogin);
  app.use('/api/public', limitarPublico);
  app.use(quitarCabecerasInternas);
  app.use(autenticarJwt((token) => jwt.verifyAsync(token)));
  for (const proxy of crearProxies(urlsServicios())) app.use(proxy);

  // Lo que no se enruta arriba lo atiende Nest: /api/public/* (agregado) y /health.
  app.setGlobalPrefix('api', { exclude: ['health'] });

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();
