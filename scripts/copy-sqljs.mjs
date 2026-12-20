// Copies the sql.js WebAssembly binary into /public so the SQL injection lab
// can run a real SQLite database in the browser.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules/sql.js/dist/sql-wasm-browser.wasm");
const dest = join(root, "public/sqljs/sql-wasm-browser.wasm");
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
console.log("copied sql-wasm-browser.wasm -> public/sqljs/");
