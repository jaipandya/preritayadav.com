import type { Plugin } from "vite";
import { storeFile } from "../lib/builtSite/routes";

/** `bun dev` has no `public/_redirects`, so this leads the addresses of a build to their files (lib/builtSite/routes.ts). */
export function apiPlugin(): Plugin {
  return {
    name: "build-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [address] = (req.url ?? "").split("?");
        const file = storeFile(address);
        if (file) req.url = file;
        next();
      });
    },
  };
}
