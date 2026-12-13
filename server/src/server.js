import { createServer } from "node:http";
import { createApp } from "./app.js";

const app = createApp();
const port = Math.max(1, Math.min(65535, Number(process.env.PORT) || 8080));
const server = createServer(app);

server.listen(port, "0.0.0.0", () => {
  process.stdout.write("Eternal Realm account service listening on :" + port + "\n");
});

function shutdown(signal) {
  process.stdout.write(signal + " received; shutting down\n");
  server.close(() => {
    app.locals.db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
