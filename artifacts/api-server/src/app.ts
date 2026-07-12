import path from "node:path";
import fs from "node:fs";
import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

// Directory containing the built frontend (artifacts/agrisetu-ai/dist/public),
// produced by `pnpm --filter @workspace/agrisetu-ai run build`. This file is
// bundled by esbuild into artifacts/api-server/dist/index.mjs, so __dirname
// at runtime is artifacts/api-server/dist.
const staticDir = path.resolve(__dirname, "../../agrisetu-ai/dist/public");
const hasStaticBuild = fs.existsSync(path.join(staticDir, "index.html"));

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve the built frontend (if present) so a single service can host both
// the API and the static site — no separate frontend host/CORS needed.
if (hasStaticBuild) {
  app.use(express.static(staticDir));

  // SPA fallback: any non-API GET request that doesn't match a static file
  // gets index.html so client-side routing (wouter) can take over.
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(staticDir, "index.html"));
  });
} else {
  logger.warn(
    { staticDir },
    "No frontend build found — build @workspace/agrisetu-ai before deploying " +
      "if you want this service to also serve the frontend.",
  );
}

export default app;
