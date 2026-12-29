import { bindings, defineConfig, defineWorker } from "cf/config";

// Names the local D1 file used by every mode except production. Not a real database.
const LOCAL_DB_ID = "00000000-0000-4000-8000-000000000001";
const DB_ID = "007e09f4-4866-4705-b7df-c6828423b5c5";

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: "freeo",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-29",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    observability: {
      enabled: true,
      logs: { enabled: true, headSamplingRate: 1 },
      traces: { enabled: true, headSamplingRate: 0.01 },
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "freeo-db", id: mode === "production" ? DB_ID : LOCAL_DB_ID }),
      PHOTOS: bindings.r2({ name: "freeo-photos" }),
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  }),
}));
