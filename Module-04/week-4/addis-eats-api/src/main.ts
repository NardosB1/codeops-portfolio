import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { json, urlencoded } from "express";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { AppModule } from "./app.module";

import { default as helmet } from "helmet";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = new Logger("Bootstrap");
  const configService = app.get(ConfigService);

  const port = configService.getOrThrow<number>("PORT");
  const corsOrigin = configService.getOrThrow<string>("CORS_ORIGIN");
  const nodeEnv = configService.getOrThrow<string>("NODE_ENV");

  // Security headers & body size caps
  app.use(helmet());
  app.use(json({ limit: "100kb" }));
  app.use(urlencoded({ extended: true, limit: "100kb" }));

  app.enableCors({
    origin: corsOrigin.split(",").map((origin) => origin.trim()),
    credentials: true,
  });

  app.setGlobalPrefix("api/v1");
  app.enableShutdownHooks();

  // OpenAPI / Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle("Addis Eats API")
    .setDescription(
      "Food delivery backend for Addis Ababa. Money is represented in santim (integer).",
    )
    .setVersion("1.0")
    .addBearerAuth()
    .addTag("health", "Service liveness endpoints")
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  if (nodeEnv !== "production") {
    const specPath = resolve(process.cwd(), "openapi.json");
    writeFileSync(specPath, JSON.stringify(document, null, 2));
    logger.log(`OpenAPI spec written to ${specPath}`);
  }

  await app.listen(port);
  logger.log(`Addis Eats API listening on http://localhost:${port}/api/v1`);
  logger.log(`Swagger UI available at http://localhost:${port}/docs`);
}

void bootstrap();
