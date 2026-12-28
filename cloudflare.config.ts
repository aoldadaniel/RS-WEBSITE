import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  accountId: "d6b2b6763eb45332f7cf5cf791814395",
  worker: {
    name: "rs-youtube-proxy",
    entrypoint: "./cloudflare-worker.js",
    compatibilityDate: "2026-12-27",
    workersDev: true,
    env: {
      DB: bindings.d1({
        id: "0d0433b1-b17c-4055-b1f5-fda74b56619e",
        name: "rs-website-data",
      }),
      SETUP_CODE: bindings.secret(),
      YOUTUBE_API_KEY: bindings.secret(),
    },
    observability: {
      enabled: true,
      headSamplingRate: 1,
      redactQueryString: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: {
        enabled: false,
        headSamplingRate: 1,
        persist: true,
      },
    },
  },
});
