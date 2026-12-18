import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "a158719ab9bc61951cf7ca8463e5ac70",
  worker: defineWorker({
    name: "wash-guide",
    // 正式流量只走自定义域。分支和版本预览单独保留。
    workersDev: false,
    previewUrls: true,
    placement: { mode: "smart" },
    domains: ["wash.kokoda.fun"],
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-17",
    observability: {
      enabled: true,
      // URL 可能带搜索词 q，日志和追踪只需记录请求路径。
      redactQueryString: true,
      issues: { enabled: true },
      traces: { enabled: true },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/img/*", "!/thumb/*"],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
