"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import initSqlJs, { type Database, type SqlValue } from "sql.js";
import { Database as DbIcon, Loader2, LogIn, RotateCcw, Search, ShieldCheck, ShieldOff } from "lucide-react";
import { Callout, FlagForm, LabFrame, useLab } from "./LabFrame";

const FLAG = "FLAG{un10n_s3lect_ftw}";

const SEED = `
CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password TEXT, role TEXT);
INSERT INTO users VALUES (1, 'admin', 'Xq9!vR2#mL7@pK4z', 'administrator');
INSERT INTO users VALUES (2, 'alice', 'correct-horse-battery', 'editor');
INSERT INTO users VALUES (3, 'bob', 'hunter2', 'customer');
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price REAL, category TEXT);
INSERT INTO products VALUES (1, 'USB Rubber Duck', 49.99, 'hardware');
INSERT INTO products VALUES (2, 'Lock Pick Set', 34.50, 'hardware');
INSERT INTO products VALUES (3, 'Faraday Bag', 19.00, 'hardware');
INSERT INTO products VALUES (4, 'Security+ Study Guide', 39.99, 'books');
INSERT INTO products VALUES (5, 'The Web Application Hacker''s Handbook', 44.00, 'books');
INSERT INTO products VALUES (6, 'Hoodie (black, obviously)', 59.00, 'apparel');
CREATE TABLE secrets (id INTEGER PRIMARY KEY, flag TEXT, note TEXT);
INSERT INTO secrets VALUES (1, '${FLAG}', 'never expose this table');
`;

type Rows = { columns: string[]; values: SqlValue[][] };
type QueryView = { parts: { text: string; user: boolean }[]; error?: string; rows?: Rows };

export default function SqlInjectionLab() {
  const { solved, complete } = useLab("sql-injection");
  const sqlRef = useRef<Awaited<ReturnType<typeof initSqlJs>> | null>(null);
  const [db, setDb] = useState<Database | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [patched, setPatched] = useState(false);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [login, setLogin] = useState<QueryView & { user?: SqlValue[] }>();

  const [q, setQ] = useState("");
  const [search, setSearch] = useState<QueryView>();

  const resetDb = useCallback(() => {
    if (!sqlRef.current) return;
    const fresh = new sqlRef.current.Database();
    fresh.run(SEED);
    setDb((old) => {
      old?.close();
      return fresh;
    });
    setLogin(undefined);
    setSearch(undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    initSqlJs({ locateFile: (f) => `/sqljs/${f}` })
      .then((SQL) => {
        if (cancelled) return;
        sqlRef.current = SQL;
        resetDb();
      })
      .catch((e) => setLoadError(String(e)));
    return () => {
      cancelled = true;
    };
  }, [resetDb]);

  function run(sql: string, params?: SqlValue[]): { rows?: Rows; error?: string } {
    if (!db) return { error: "database not ready" };
    try {
      if (params) {
        const stmt = db.prepare(sql);
        stmt.bind(params);
        const values: SqlValue[][] = [];
        while (stmt.step()) values.push(stmt.get());
        const columns = stmt.getColumnNames();
        stmt.free();
        return { rows: { columns, values } };
      }
      const res = db.exec(sql);
      const first = res[0];
      return { rows: first ? { columns: first.columns, values: first.values } : { columns: [], values: [] } };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  function doLogin(e: React.FormEvent) {
    e.preventDefault();
    let view: QueryView;
    if (patched) {
      const sql = "SELECT id, username, role FROM users WHERE username = ? AND password = ?";
      view = { parts: [{ text: sql, user: false }], ...run(sql, [username, password]) };
    } else {
      const parts = [
        { text: "SELECT id, username, role FROM users WHERE username = '", user: false },
        { text: username, user: true },
        { text: "' AND password = '", user: false },
        { text: password, user: true },
        { text: "'", user: false },
      ];
      view = { parts, ...run(parts.map((p) => p.text).join("")) };
    }
    const user = view.rows?.values[0];
    setLogin({ ...view, user });
    if (!patched && user && user[1] === "admin") complete(1);
  }

  function doSearch(e: React.FormEvent) {
    e.preventDefault();
    if (patched) {
      const sql = "SELECT name, price FROM products WHERE name LIKE ?";
      setSearch({ parts: [{ text: sql, user: false }], ...run(sql, [`%${q}%`]) });
    } else {
      const parts = [
        { text: "SELECT name, price FROM products WHERE name LIKE '%", user: false },
        { text: q, user: true },
        { text: "%'", user: false },
      ];
      setSearch({ parts, ...run(parts.map((p) => p.text).join("")) });
    }
  }

  if (loadError) return <LabFrame id="sql-injection"><p className="text-rose-300">Couldn&apos;t load SQLite: {loadError}</p></LabFrame>;

  return (
    <LabFrame id="sql-injection">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-ink-300">
          <DbIcon className="size-4 text-cyber" />
          {db ? "SQLite 3 (WebAssembly) running in your browser." : (
            <span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Loading SQLite…</span>
          )}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setPatched((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${
              patched ? "border-cyber/50 bg-cyber/10 text-cyber" : "border-rose-400/40 bg-rose-400/10 text-rose-300"
            }`}
          >
            {patched ? <ShieldCheck className="size-4" /> : <ShieldOff className="size-4" />}
            {patched ? "Patched mode: parameterized queries" : "Vulnerable mode: string concatenation"}
          </button>
          <button onClick={resetDb} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-600 px-3 py-1.5 text-sm text-ink-300 hover:text-ink-100" title="Rebuild the database from scratch">
            <RotateCcw className="size-3.5" /> Reset DB
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Login */}
        <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Objective 1 · Staff login</p>
          <p className="mt-1 text-sm text-ink-300">Log in as <b className="text-ink-100">admin</b> without knowing the password.</p>
          <form onSubmit={doLogin} className="mt-4 space-y-2.5">
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" spellCheck={false} className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" spellCheck={false} className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500" />
            <button disabled={!db} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink-100 px-3 py-2 text-sm font-medium text-ink-900 hover:bg-white disabled:opacity-50">
              <LogIn className="size-4" /> Sign in
            </button>
          </form>
          {login && (
            <div className="mt-4 space-y-3">
              <QueryBox view={login} />
              {login.error ? null : login.user ? (
                <Callout tone={login.user[1] === "admin" ? "success" : "info"} title={`Welcome back, ${login.user[1]}!`}>
                  Signed in with role <b>{String(login.user[2])}</b>.{" "}
                  {login.user[1] === "admin" ? "You bypassed authentication: the password check never ran." : "Close, but you want admin."}
                </Callout>
              ) : (
                <p className="text-sm text-rose-300">Invalid username or password.</p>
              )}
            </div>
          )}
        </div>

        {/* Search */}
        <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Objective 2 · Product search</p>
          <p className="mt-1 text-sm text-ink-300">Somewhere in this database is a table you were never meant to see. Pull the flag out through the search box.</p>
          <form onSubmit={doSearch} className="mt-4 flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" spellCheck={false} className="min-w-0 flex-1 rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-sm text-ink-100 outline-none focus:border-ink-500" />
            <button disabled={!db} className="grid size-9 place-items-center rounded-lg bg-ink-100 text-ink-900 hover:bg-white disabled:opacity-50" aria-label="Search">
              <Search className="size-4" />
            </button>
          </form>
          {search && (
            <div className="mt-4 space-y-3">
              <QueryBox view={search} />
              {search.rows && (
                search.rows.values.length ? (
                  <div className="max-h-56 overflow-auto rounded-lg border border-ink-700">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="bg-ink-800 text-ink-300">
                        <tr>{search.rows.columns.map((c, i) => <th key={i} className="px-3 py-2 font-medium">{c}</th>)}</tr>
                      </thead>
                      <tbody>
                        {search.rows.values.map((r, i) => (
                          <tr key={i} className="border-t border-ink-700">
                            {r.map((v, j) => <td key={j} className="whitespace-pre-wrap px-3 py-1.5 text-ink-100">{String(v)}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="text-sm text-ink-400">No products found.</p>
              )}
            </div>
          )}
          <div className="mt-4">
            <FlagForm
              onSubmit={(v) => {
                const ok = v.trim() === FLAG;
                if (ok) complete(2);
                return ok;
              }}
            />
          </div>
        </div>
      </div>

      {!solved.every(Boolean) && (
        <details className="mt-5 rounded-xl border border-ink-700 bg-ink-900/40 px-4 py-3 text-sm text-ink-300">
          <summary className="cursor-pointer text-ink-100">Stuck? Hints</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Type a single <code className="text-ink-100">&apos;</code> into a field and read the error. You&apos;re now writing SQL.</li>
            <li><code className="text-ink-100">--</code> comments out the rest of the query. What if the username were <code className="text-ink-100">admin&apos;--</code>?</li>
            <li>The search query returns <b>2 columns</b>. Your UNION SELECT must too.</li>
            <li>SQLite lists every table in <code className="text-ink-100">sqlite_master</code>: try <code className="text-ink-100">&apos; UNION SELECT name, sql FROM sqlite_master--</code></li>
          </ul>
        </details>
      )}
      {patched && (
        <div className="mt-5">
          <Callout tone="success" title="Patched mode">
            Queries now use <code>?</code> placeholders and bound parameters. Your input is sent separately as data, so quotes and
            comments are just characters. Try your payloads again.
          </Callout>
        </div>
      )}
    </LabFrame>
  );
}

function QueryBox({ view }: { view: QueryView }) {
  return (
    <div className="overflow-hidden rounded-lg border border-ink-700 bg-ink-950">
      <p className="border-b border-ink-700 px-3 py-1.5 text-[11px] uppercase tracking-wider text-ink-400">Query sent to database</p>
      <pre className="whitespace-pre-wrap break-all px-3 py-2 font-mono text-xs leading-relaxed text-sky-200">
        {view.parts.map((p, i) => (p.user ? <mark key={i} className="rounded bg-amber-300/20 px-0.5 text-amber-200">{p.text}</mark> : <span key={i}>{p.text}</span>))}
      </pre>
      {view.error && <p className="border-t border-ink-700 px-3 py-2 font-mono text-xs text-rose-300">Error: {view.error}</p>}
    </div>
  );
}
