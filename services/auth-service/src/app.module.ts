import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      schema: 'auth',
      autoLoadEntities: true,
      synchronize: false, // el esquema lo crea db/init.sql
    }),
    AuthModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
