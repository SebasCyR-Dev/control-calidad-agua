import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeoModule } from './geo.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      schema: 'geo',
      autoLoadEntities: true,
      synchronize: false, // el esquema lo crea db/init.sql
    }),
    GeoModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
