import { execFileSync } from "node:child_process";
import { createServer, connect, type Server as TcpServer } from "node:net";
import type { Server as HttpServer } from "node:http";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

// Dev and preview servers listen on this Mac's Tailscale (tailnet) address and on localhost, so other devices on the
// tailnet and this Mac can open the site and the LAN cannot. TAILNET_HOST overrides the tailnet address; without
// Tailscale they listen on localhost only.
const TAILSCALE_CLI = "/Applications/Tailscale.app/Contents/MacOS/Tailscale";

function tailscale(args: string[]): string {
  try {
    return execFileSync(TAILSCALE_CLI, args, { encoding: "utf8", timeout: 3000 }).trim();
  } catch {
    return "";
  }
}

const host = process.env.TAILNET_HOST || tailscale(["ip", "-4"]).split("\n")[0] || "127.0.0.1";
const server = {
  host,
  port: 5421, // shader-poster keeps 5420
  strictPort: true,
  // Vite blocks unknown Host headers; the tailnet's MagicDNS names (*.ts.net) are allowed.
  allowedHosts: [".ts.net"],
};

const LOOPBACK = "127.0.0.1";
/** Browsers may try IPv6 first for "localhost", so the mirror listens on both loopback addresses. */
const LOOPBACKS = [LOOPBACK, "::1"];

function listenMirror(address: string): TcpServer {
  const tcp = createServer((client) => {
    const upstream = connect(server.port, host);
    client.pipe(upstream).pipe(client);
    const drop = (): void => {
      client.destroy();
      upstream.destroy();
    };
    client.on("error", drop);
    upstream.on("error", drop);
  });
  tcp.on("error", (error) =>
    console.warn(`[localhost] ${address} port ${server.port} not mirrored:`, error),
  );
  tcp.listen(server.port, address);
  return tcp;
}

/**
 * Vite listens on one address, so a second listener on localhost passes each TCP connection (HTTP and the HMR
 * websocket) through to the tailnet server. 0.0.0.0 would cover both, but it would also open the site to the LAN.
 */
function localhostMirror(): import("vite-plus").Plugin {
  const mirror = (http: HttpServer | null): void => {
    if (!http || host === LOOPBACK || host === "localhost") return;
    const mirrors: TcpServer[] = [];
    http.once("listening", () => {
      for (const address of LOOPBACKS) mirrors.push(listenMirror(address));
    });
    http.once("close", () => {
      for (const tcp of mirrors) tcp.close();
    });
  };
  return {
    name: "localhost-mirror",
    configureServer: (dev) => mirror(dev.httpServer as HttpServer | null),
    configurePreviewServer: (preview) => mirror(preview.httpServer as HttpServer | null),
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localhostMirror()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  server,
  preview: server,
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      // Erosion verifier: a function above cyclomatic complexity 10 fails the check.
      complexity: ["error", 10],
    },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.ts"],
  },
});
