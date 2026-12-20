import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import check from "./api/check.js";
const files = {
  "/style.css": "text/css",
  "/script.js": "text/javascript",
  "/index.html": "text/html; charset=utf-8",
  "/192.png": "image/png",
  "/512.png": "image/png",
  "/manifest.json": "application/manifest+json",
  "/sw.js": "text/javascript",
};
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname.replace(
      /^\/$/,
      "/index.html",
    );
    if (path === "/api/check") {
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 20000) {
          res.writeHead(413).end();
          return;
        }
      }
      req.body = body ? JSON.parse(body) : null;
      res.status = (n) => {
        res.statusCode = n;
        return res;
      };
      res.json = (data) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(data));
      };
      return await check(req, res);
    }
    if (!Object.hasOwn(files, path)) return res.writeHead(404).end();
    res.setHeader("Content-Type", files[path]);
    res.end(await readFile(new URL("./site" + path, import.meta.url)));
  } catch {
    res.writeHead(400).end();
  }
}).listen(process.env.PORT || 3000, "0.0.0.0");
