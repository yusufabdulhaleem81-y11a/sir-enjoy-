import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { request as proxyRequest } from "node:https";
import { request as proxyHttpRequest } from "node:http";

const root = resolve(process.cwd(), "dist");
const port = Number(process.env.PORT || 4173);
const apiUpstream = process.env.API_UPSTREAM
  ? new URL(process.env.API_UPSTREAM)
  : null;
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    if (!apiUpstream) {
      response.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ error: { code: "api_not_configured", message: "API_UPSTREAM is not configured" } }));
      return;
    }
    const proxy = apiUpstream.protocol === "https:" ? proxyRequest : proxyHttpRequest;
    const upstreamRequest = proxy(
      {
        protocol: apiUpstream.protocol,
        hostname: apiUpstream.hostname,
        port: apiUpstream.port || undefined,
        path: `${pathname}${new URL(request.url || "/", "http://localhost").search}`,
        method: request.method,
        headers: {
          ...request.headers,
          host: apiUpstream.host,
        },
      },
      (upstreamResponse) => {
        const headers = { ...upstreamResponse.headers };
        if (headers["set-cookie"]) {
          headers["set-cookie"] = headers["set-cookie"].map((cookie) =>
            cookie.replace(/;\s*SameSite=None/gi, "; SameSite=Lax"),
          );
        }
        response.writeHead(upstreamResponse.statusCode || 502, headers);
        upstreamResponse.pipe(response);
      },
    );
    upstreamRequest.on("error", () => {
      response.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ error: { code: "bad_gateway", message: "API temporarily unavailable" } }));
    });
    request.pipe(upstreamRequest);
    return;
  }
  const relativePath = decodeURIComponent(pathname).replace(/^\/+/, "");
  const filePath = resolve(root, relativePath);

  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  let target = filePath;
  try {
    if ((await stat(target)).isDirectory()) target = resolve(target, "index.html");
  } catch {
    target = resolve(root, "index.html");
  }

  try {
    const body = await readFile(target);
    response.writeHead(200, {
      "Content-Type": mimeTypes[extname(target).toLowerCase()] || "application/octet-stream",
      "Cache-Control": target.includes(`${sep}assets${sep}`)
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}).listen(port, "0.0.0.0", () => {
  console.log(`Sir Enjoy frontend listening on port ${port}`);
});
