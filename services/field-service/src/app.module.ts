import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FieldModule } from './field.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      schema: 'field',
      autoLoadEntities: true,
      synchronize: false, // el esquema lo crea db/init.sql
    }),
    FieldModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
