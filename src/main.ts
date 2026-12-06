import "reflect-metadata";
import fs from "fs";
import path from "path";
import express from "express";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { env } from "./common/config/env";

const BACKEND_ROUTE_PREFIXES = [
  "/health",
  "/docs",
  "/stockOverview/load",
  "/configuration/load",
  "/measurement/",
  "/product/",
  "/weighingPoint/",
  "/gateway/",
  "/iotNode/"
];

export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });

  app.enableCors({ origin: true });

  // Strip /api prefix so the built React frontend (calling /api/<command>)
  // works seamlessly on the same origin as the NestJS backend without a proxy.
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use((req: express.Request, _res: express.Response, next: express.NextFunction) => {
    if (req.url === "/api" || req.url.startsWith("/api/")) {
      req.url = req.url.slice(4) || "/";
    }
    next();
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true }
    })
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle("BIOT Automatic Inventory Monitoring – uuApp Backend (Tým 4)")
    .setDescription(
      "Enterprise NestJS + Mongoose implementace backendu podle `BIOT DL Application Model - Tým 4` (12 Commands, 5 Mongoose Schemas & DAOs, Application Profiles)."
    )
    .setVersion("1.0.0")
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, document, {
    swaggerOptions: {
      docExpansion: "list",
      persistAuthorization: true
    }
  });

  // Serve built React/Vite frontend if frontend/dist exists; otherwise redirect '/' to '/docs'.
  const frontendDistDir = path.resolve(process.cwd(), "frontend", "dist");
  const frontendIndexFile = path.join(frontendDistDir, "index.html");
  if (fs.existsSync(frontendIndexFile)) {
    expressApp.use(express.static(frontendDistDir, { index: false }));
    expressApp.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (req.method !== "GET") {
        return next();
      }
      const reqPath = req.path || "/";
      if (BACKEND_ROUTE_PREFIXES.some((prefix) => reqPath === prefix || reqPath.startsWith(prefix))) {
        return next();
      }
      return res.sendFile(frontendIndexFile);
    });
  } else {
    const httpAdapter = app.getHttpAdapter();
    httpAdapter.get("/", (_req: unknown, res: any) => {
      res.redirect("/docs");
    });
  }

  return app;
}

async function bootstrap() {
  const app = await createApp();
  await app.listen(env.PORT, env.HOST);
  console.log(`🚀 BIOT NestJS + Mongoose Backend running at http://localhost:${env.PORT}`);
  console.log(`📘 Interactive Swagger UI available at http://localhost:${env.PORT}/docs`);
}

if (require.main === module) {
  bootstrap().catch((err) => {
    console.error("Failed to start BIOT NestJS Backend:", err);
    process.exit(1);
  });
}
