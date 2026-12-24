import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Plugin } from "vite";

const FOLDER = join(import.meta.dirname, "../lib/cursor/takes");
const MAX_BYTES = 4_000_000;

/**
 * Lets the rehearsal panel save a recording into lib/cursor/takes. Only in `bun dev`, never in the built site.
 * PUT saves, DELETE removes. Other websites cannot call it: these methods need permission that is not given.
 */
export function takesPlugin(): Plugin {
  return {
    name: "cursor-takes",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__takes", async (req, res) => {
        const answer = (code: number) => {
          res.statusCode = code;
          res.end();
        };
        const id = (req.url ?? "").slice(1);
        const { origin, host } = req.headers;
        if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return answer(403);
        if (!/^(scene|moment|reaction|rare)-[a-z0-9-]+$/.test(id)) return answer(400);
        const file = join(FOLDER, `${id}.json`);
        try {
          if (req.method === "DELETE") {
            await unlink(file);
            return answer(204);
          }
          if (req.method !== "PUT") return answer(405);
          let body = "";
          for await (const chunk of req) {
            body += chunk;
            if (body.length > MAX_BYTES) return answer(413);
          }
          const take = JSON.parse(body);
          if (take.version !== 1 || take.id !== id || !Array.isArray(take.steps)) return answer(400);
          await mkdir(FOLDER, { recursive: true });
          await writeFile(file, JSON.stringify(take));
          answer(204);
        } catch {
          answer(500);
        }
      });
    },
  };
}
