import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { exec } from 'node:child_process';

function openUrl(url: string) {
  // Abre no browser padrão (Windows/macOS/Linux) sem depender de libs ESM
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  const cmd = isWin
    ? `start "" "${url}"`
    : isMac
      ? `open "${url}"`
      : `xdg-open "${url}"`;
  exec(cmd);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({ origin: '*' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Inventory Recorder API')
    .setDescription('API NestJS + Supabase')
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'bearerAuth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  const docsUrl = `http://localhost:${port}/docs`;
  console.log(`📚 Swagger: ${docsUrl}`);

  // ✅ abre automaticamente SOMENTE em dev
  const isDev = process.env.NODE_ENV !== 'production';
  if (isDev) openUrl(docsUrl);
}

bootstrap();
