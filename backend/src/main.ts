import { startServer } from "./app.js";

const app = await startServer();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    app.log.info({ signal }, "Shutting down");
    void app.close().finally(() => process.exit(0));
  });
}
