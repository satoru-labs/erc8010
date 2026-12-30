import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { once } from "node:events";
import sirv from "sirv";

export async function serve(port) {
  if (!existsSync("out/index.html")) throw new Error("Run npm run build first");
  const server = createServer(sirv("out"));
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, stop: () => server.close() };
}

if (import.meta.main) {
  const { url } = await serve(Number(process.env.PORT ?? 3000));
  console.log(`Serving the static export at ${url}`);
}
