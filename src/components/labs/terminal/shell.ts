/**
 * A tiny, read-only, in-memory Unix shell for CTF-style terminal labs.
 * Supports pipes, quoting, globbing and the ~30 commands learners need most.
 */

export type FileNode = { type: "file"; content: string; restricted?: boolean };
export type DirNode = { type: "dir"; children: Record<string, FsNode>; restricted?: boolean };
export type FsNode = FileNode | DirNode;

export type Scenario = {
  id: string;
  user: string;
  host: string;
  home: string;
  root: DirNode;
  motd: string[];
  flag: string;
  hints: string[];
};

export type ExecResult = {
  /** Lines to print (may contain ANSI SGR color codes). */
  out: string[];
  clear?: boolean;
  /** Set when the user ran `submit <value>`. */
  submitted?: string;
  hint?: boolean;
};

// ANSI helpers --------------------------------------------------------------
const C = {
  blue: (s: string) => `\x1b[1;34m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  magenta: (s: string) => `\x1b[35m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  matchHl: (s: string) => `\x1b[1;31m${s}\x1b[0m`,
};

// FS helpers -----------------------------------------------------------------
export function dir(children: Record<string, FsNode> = {}, restricted = false): DirNode {
  return { type: "dir", children, restricted };
}
export function file(content: string, restricted = false): FileNode {
  return { type: "file", content, restricted };
}

type Token = { value: string; quoted: boolean };

function tokenize(line: string): Token[][] {
  const pipeline: Token[][] = [[]];
  let cur = "";
  let quoted = false;
  let inToken = false;
  let quote: '"' | "'" | null = null;
  const push = () => {
    if (inToken) pipeline[pipeline.length - 1].push({ value: cur, quoted });
    cur = "";
    quoted = false;
    inToken = false;
  };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      // Like bash: inside double quotes a backslash only escapes $ ` " \
      else if (ch === "\\" && quote === '"' && '$`"\\'.includes(line[i + 1] ?? "")) cur += line[++i];
      else cur += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      quoted = true;
      inToken = true;
    } else if (ch === "\\" && i + 1 < line.length) {
      cur += line[++i];
      inToken = true;
    } else if (ch === "|") {
      push();
      pipeline.push([]);
    } else if (/\s/.test(ch)) {
      push();
    } else {
      cur += ch;
      inToken = true;
    }
  }
  if (quote) throw new Error("unexpected EOF while looking for matching quote");
  push();
  return pipeline;
}

function globToRegex(glob: string) {
  const re = glob.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${re}$`);
}

function sizeOf(n: FsNode) {
  return n.type === "file" ? new TextEncoder().encode(n.content).length : 4096;
}

function utf8ToB64(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
function b64ToUtf8(s: string) {
  const bin = atob(s.replace(/\s+/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
export const encodeB64 = utf8ToB64;

function expandTrSet(set: string) {
  let out = "";
  for (let i = 0; i < set.length; i++) {
    if (set[i + 1] === "-" && i + 2 < set.length) {
      const a = set.charCodeAt(i);
      const b = set.charCodeAt(i + 2);
      for (let c = a; c <= b; c++) out += String.fromCharCode(c);
      i += 2;
    } else out += set[i];
  }
  return out;
}

function toLines(s: string) {
  if (s === "") return [];
  const lines = s.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/** Splits combined short flags: -rni -> r, n, i. Returns [flags, positional]. */
function parseFlags(args: string[], withValue: string[] = []) {
  const flags = new Map<string, string | true>();
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--") {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith("--")) {
      flags.set(a.slice(2), true);
    } else if (a.startsWith("-") && a.length > 1 && !/^-\d/.test(a)) {
      const letters = a.slice(1);
      for (let j = 0; j < letters.length; j++) {
        const f = letters[j];
        if (withValue.includes(f)) {
          const v = letters.slice(j + 1) || args[++i] || "";
          flags.set(f, v);
          break;
        }
        flags.set(f, true);
      }
    } else rest.push(a);
  }
  return { flags, rest };
}

export class Shell {
  cwd: string[];
  history: string[] = [];

  constructor(public scenario: Scenario) {
    this.cwd = this.split(scenario.home);
  }

  get homeSegs() {
    return this.split(this.scenario.home);
  }

  split(p: string) {
    return p.split("/").filter(Boolean);
  }

  prompt() {
    const abs = "/" + this.cwd.join("/");
    const home = this.scenario.home;
    const shown = abs === home ? "~" : abs.startsWith(home + "/") ? "~" + abs.slice(home.length) : abs;
    return { user: `${this.scenario.user}@${this.scenario.host}`, path: shown };
  }

  resolve(path: string): string[] {
    let segs: string[];
    if (path === "~" || path.startsWith("~/")) segs = [...this.homeSegs, ...this.split(path.slice(1))];
    else if (path.startsWith("/")) segs = this.split(path);
    else segs = [...this.cwd, ...this.split(path)];
    const out: string[] = [];
    for (const s of segs) {
      if (s === ".") continue;
      if (s === "..") out.pop();
      else out.push(s);
    }
    return out;
  }

  node(segs: string[]): FsNode | undefined {
    let n: FsNode = this.scenario.root;
    for (const s of segs) {
      if (n.type !== "dir" || !n.children[s]) return undefined;
      n = n.children[s];
    }
    return n;
  }

  /** Expand unquoted globs like *.log against the filesystem. */
  private expand(tokens: Token[]): string[] {
    const out: string[] = [];
    for (const t of tokens) {
      let v = t.value;
      if (!t.quoted && (v === "~" || v.startsWith("~/"))) v = this.scenario.home + v.slice(1);
      if (t.quoted || !/[*?]/.test(v)) {
        out.push(v);
        continue;
      }
      const slash = v.lastIndexOf("/");
      const dirPart = slash >= 0 ? v.slice(0, slash + 1) : "";
      const pattern = v.slice(slash + 1);
      const d = this.node(this.resolve(dirPart || "."));
      if (d?.type === "dir" && !d.restricted) {
        const re = globToRegex(pattern);
        const matches = Object.keys(d.children)
          .filter((name) => re.test(name) && (pattern.startsWith(".") || !name.startsWith(".")))
          .sort()
          .map((name) => dirPart + name);
        if (matches.length) {
          out.push(...matches);
          continue;
        }
      }
      out.push(v);
    }
    return out;
  }

  complete(partial: string): string[] {
    const slash = partial.lastIndexOf("/");
    const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : "";
    const prefix = partial.slice(slash + 1);
    const d = this.node(this.resolve(dirPart || "."));
    if (d?.type !== "dir" || d.restricted) return [];
    return Object.entries(d.children)
      .filter(([name]) => name.startsWith(prefix) && (prefix.startsWith(".") || !name.startsWith(".")))
      .map(([name, n]) => dirPart + name + (n.type === "dir" ? "/" : ""))
      .sort();
  }

  exec(line: string): ExecResult {
    const trimmed = line.trim();
    if (!trimmed) return { out: [] };
    this.history.push(trimmed);
    if (/(^|[^|])[<>]/.test(trimmed.replace(/'[^']*'|"[^"]*"/g, ""))) {
      return { out: [C.red("bash: redirection is disabled in this lab (read-only filesystem)")] };
    }
    let pipeline: Token[][];
    try {
      pipeline = tokenize(trimmed);
    } catch (e) {
      return { out: [C.red(`bash: ${(e as Error).message}`)] };
    }
    let stdin: string | null = null;
    const errors: string[] = [];
    let result: ExecResult = { out: [] };
    for (let i = 0; i < pipeline.length; i++) {
      const tokens = pipeline[i];
      if (tokens.length === 0) return { out: [C.red("bash: syntax error near unexpected token `|'")] };
      const [cmd, ...args] = this.expand(tokens);
      const tty = i === pipeline.length - 1;
      const r = this.run(cmd, args, stdin, tty);
      errors.push(...r.err);
      stdin = r.stdout;
      if (r.extra) result = { ...result, ...r.extra };
    }
    const outLines = toLines(stdin ?? "");
    return { ...result, out: [...errors.map(C.red), ...outLines] };
  }

  private run(
    cmd: string,
    args: string[],
    stdin: string | null,
    tty: boolean,
  ): { stdout: string; err: string[]; extra?: Partial<ExecResult> } {
    const err: string[] = [];
    const ok = (stdout: string, extra?: Partial<ExecResult>) => ({ stdout, err, extra });

    const readFile = (p: string, name = cmd): string | null => {
      const n = this.node(this.resolve(p));
      if (!n) {
        err.push(`${name}: ${p}: No such file or directory`);
        return null;
      }
      if (n.restricted) {
        err.push(`${name}: ${p}: Permission denied`);
        return null;
      }
      if (n.type === "dir") {
        err.push(`${name}: ${p}: Is a directory`);
        return null;
      }
      return n.content;
    };
    const inputs = (files: string[]): string | null => {
      if (files.length === 0) return stdin ?? "";
      const parts = files.map((f) => readFile(f)).filter((x): x is string => x !== null);
      return parts.map((p) => (p.endsWith("\n") || p === "" ? p : p + "\n")).join("");
    };

    switch (cmd) {
      case "help":
        return ok(
          [
            "Available commands:",
            "  ls [-a] [-l] [path]     list directory contents",
            "  cd [dir]                change directory",
            "  pwd                     print working directory",
            "  cat <file...>           print files",
            "  head/tail [-n N]        first/last lines",
            "  grep [-rinvcoE] pat     search text",
            "  find [path] -name pat   find files (-type f|d)",
            "  wc [-l]                 count lines/words/chars",
            "  sort [-nru] | uniq [-c] sort & count lines",
            "  cut -d X -f N           select fields",
            "  awk '{print $N}'        print a column",
            "  tr SET1 SET2 | tr -d S  translate/delete characters",
            "  base64 [-d]             encode/decode base64",
            "  rev                     reverse each line",
            "  echo, whoami, id, hostname, uname, file, history, clear",
            "",
            "  hint                    get a nudge",
            "  submit FLAG{...}        submit your answer",
            "",
            "Pipes work:  cat file | grep word | wc -l",
          ].join("\n"),
        );

      case "ls": {
        const { flags, rest } = parseFlags(args);
        const all = flags.has("a") || flags.has("A");
        const long = flags.has("l");
        const targets = rest.length ? rest : ["."];
        const blocks: string[] = [];
        for (const t of targets) {
          const n = this.node(this.resolve(t));
          if (!n) {
            err.push(`ls: cannot access '${t}': No such file or directory`);
            continue;
          }
          if (n.type === "file") {
            blocks.push(long ? this.longLine(t.split("/").pop()!, n, tty) : t);
            continue;
          }
          if (n.restricted) {
            err.push(`ls: cannot open directory '${t}': Permission denied`);
            continue;
          }
          let names = Object.keys(n.children).sort((a, b) => a.replace(/^\./, "").localeCompare(b.replace(/^\./, "")));
          if (!all) names = names.filter((x) => !x.startsWith("."));
          const entries: [string, FsNode][] = names.map((x) => [x, n.children[x]]);
          if (all && flags.has("a")) entries.unshift([".", n], ["..", n]);
          const header = targets.length > 1 ? `${t}:\n` : "";
          if (long) {
            blocks.push(header + [`total ${entries.length * 4}`, ...entries.map(([x, node]) => this.longLine(x, node, tty))].join("\n"));
          } else {
            const shown = entries.map(([x, node]) => (tty && node.type === "dir" ? C.blue(x) : x));
            blocks.push(header + (tty ? shown.join("  ") : shown.join("\n")));
          }
        }
        return ok(blocks.join("\n\n"));
      }

      case "cd": {
        const target = args[0] ?? "~";
        const segs = this.resolve(target);
        const n = this.node(segs);
        if (!n) err.push(`bash: cd: ${target}: No such file or directory`);
        else if (n.type !== "dir") err.push(`bash: cd: ${target}: Not a directory`);
        else if (n.restricted) err.push(`bash: cd: ${target}: Permission denied`);
        else this.cwd = segs;
        return ok("");
      }

      case "pwd":
        return ok("/" + this.cwd.join("/"));

      case "cat":
        return ok(inputs(args.filter((a) => a !== "-")) ?? "");

      case "head":
      case "tail": {
        let n = 10;
        const files: string[] = [];
        for (let i = 0; i < args.length; i++) {
          if (args[i] === "-n") n = parseInt(args[++i] ?? "10", 10);
          else if (/^-n\d+$/.test(args[i])) n = parseInt(args[i].slice(2), 10);
          else if (/^-\d+$/.test(args[i])) n = parseInt(args[i].slice(1), 10);
          else files.push(args[i]);
        }
        const lines = toLines(inputs(files) ?? "");
        const picked = cmd === "head" ? lines.slice(0, n) : lines.slice(Math.max(0, lines.length - n));
        return ok(picked.join("\n"));
      }

      case "grep": {
        const { flags, rest } = parseFlags(args, ["e", "m"]);
        let pattern = flags.get("e");
        if (typeof pattern !== "string") pattern = rest.shift();
        if (pattern === undefined) {
          err.push("Usage: grep [OPTION]... PATTERNS [FILE]...");
          return ok("");
        }
        const ci = flags.has("i");
        let re: RegExp;
        try {
          re = new RegExp(pattern, ci ? "gi" : "g");
        } catch {
          re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), ci ? "gi" : "g");
        }
        const recursive = flags.has("r") || flags.has("R");
        const invert = flags.has("v");
        const sources: { name: string | null; content: string }[] = [];
        if (rest.length === 0 && !recursive) {
          sources.push({ name: null, content: stdin ?? "" });
        } else {
          const paths = rest.length ? rest : ["."];
          for (const p of paths) {
            const n = this.node(this.resolve(p));
            if (!n) {
              err.push(`grep: ${p}: No such file or directory`);
              continue;
            }
            if (n.type === "dir") {
              if (!recursive) {
                err.push(`grep: ${p}: Is a directory`);
                continue;
              }
              this.walk(n, p.replace(/\/$/, ""), (path, node) => {
                if (node.type === "file" && !node.restricted) sources.push({ name: path, content: node.content });
                else if (node.restricted) err.push(`grep: ${path}: Permission denied`);
              });
            } else if (n.restricted) err.push(`grep: ${p}: Permission denied`);
            else sources.push({ name: p, content: n.content });
          }
        }
        const showName = !flags.has("h") && (sources.length > 1 || recursive);
        const out: string[] = [];
        for (const src of sources) {
          let count = 0;
          const lines = toLines(src.content);
          for (let li = 0; li < lines.length; li++) {
            const line = lines[li];
            re.lastIndex = 0;
            const hit = re.test(line);
            if (hit === invert) continue;
            count++;
            if (flags.has("l") || flags.has("c")) continue;
            const prefix = (showName && src.name ? (tty ? C.magenta(src.name) + ":" : src.name + ":") : "") + (flags.has("n") ? (tty ? C.green(String(li + 1)) + ":" : `${li + 1}:`) : "");
            if (flags.has("o") && !invert) {
              re.lastIndex = 0;
              for (const m of line.matchAll(re)) if (m[0]) out.push(prefix + (tty ? C.matchHl(m[0]) : m[0]));
            } else {
              re.lastIndex = 0;
              out.push(prefix + (tty && !invert ? line.replace(re, (m) => C.matchHl(m)) : line));
            }
          }
          if (flags.has("c")) out.push((showName && src.name ? `${src.name}:` : "") + count);
          else if (flags.has("l") && count > 0 && src.name) out.push(src.name);
        }
        return ok(out.join("\n"));
      }

      case "find": {
        const paths: string[] = [];
        let name: RegExp | null = null;
        let type: string | null = null;
        for (let i = 0; i < args.length; i++) {
          const a = args[i];
          if (a === "-name" || a === "-iname") {
            const g = args[++i] ?? "";
            name = new RegExp(globToRegex(g).source, a === "-iname" ? "i" : "");
          } else if (a === "-type") type = args[++i] ?? null;
          else if (a.startsWith("-")) {
            err.push(`find: unknown predicate '${a}'`);
            return ok("");
          } else paths.push(a);
        }
        if (!paths.length) paths.push(".");
        const out: string[] = [];
        for (const p of paths) {
          const n = this.node(this.resolve(p));
          if (!n) {
            err.push(`find: '${p}': No such file or directory`);
            continue;
          }
          const base = p.replace(/\/$/, "") || "/";
          const visit = (path: string, node: FsNode) => {
            const leaf = path.split("/").pop()!;
            const okType = !type || (type === "f" ? node.type === "file" : type === "d" ? node.type === "dir" : false);
            if (okType && (!name || name.test(leaf))) out.push(path);
          };
          visit(base, n);
          if (n.type === "dir") this.walk(n, base === "/" ? "" : base, visit, (path) => err.push(`find: '${path}': Permission denied`), true);
        }
        return ok(out.join("\n"));
      }

      case "wc": {
        const { flags, rest } = parseFlags(args);
        const text = inputs(rest) ?? "";
        const l = toLines(text).length;
        const w = text.split(/\s+/).filter(Boolean).length;
        const c = new TextEncoder().encode(text).length;
        const parts: number[] = [];
        if (flags.has("l")) parts.push(l);
        if (flags.has("w")) parts.push(w);
        if (flags.has("c") || flags.has("m")) parts.push(c);
        if (!parts.length) parts.push(l, w, c);
        const suffix = rest.length === 1 ? ` ${rest[0]}` : "";
        return ok(parts.join(" ") + suffix);
      }

      case "sort": {
        const { flags, rest } = parseFlags(args);
        let lines = toLines(inputs(rest) ?? "");
        if (flags.has("n")) lines.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || a.localeCompare(b));
        else lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        if (flags.has("r")) lines.reverse();
        if (flags.has("u")) lines = lines.filter((x, i) => i === 0 || x !== lines[i - 1]);
        return ok(lines.join("\n"));
      }

      case "uniq": {
        const { flags, rest } = parseFlags(args);
        const lines = toLines(inputs(rest) ?? "");
        const groups: [string, number][] = [];
        for (const line of lines) {
          const last = groups[groups.length - 1];
          if (last && last[0] === line) last[1]++;
          else groups.push([line, 1]);
        }
        return ok(groups.map(([l, n]) => (flags.has("c") ? `${String(n).padStart(7)} ${l}` : l)).join("\n"));
      }

      case "cut": {
        const { flags, rest } = parseFlags(args, ["d", "f"]);
        const d = typeof flags.get("d") === "string" ? (flags.get("d") as string) : "\t";
        const f = flags.get("f");
        if (typeof f !== "string") {
          err.push("cut: you must specify a list of fields (-f)");
          return ok("");
        }
        const fields = new Set<number>();
        for (const part of f.split(",")) {
          const [a, b] = part.split("-");
          const start = parseInt(a || "1", 10);
          const end = part.includes("-") ? (b ? parseInt(b, 10) : 999) : start;
          for (let i = start; i <= end; i++) fields.add(i);
        }
        const delim = d[0] ?? "\t";
        const lines = toLines(inputs(rest) ?? "").map((line) =>
          line.includes(delim) ? line.split(delim).filter((_, i) => fields.has(i + 1)).join(delim) : line,
        );
        return ok(lines.join("\n"));
      }

      case "awk": {
        let fs: string | null = null;
        const rest: string[] = [];
        for (let i = 0; i < args.length; i++) {
          if (args[i] === "-F") fs = args[++i] ?? " ";
          else if (args[i].startsWith("-F")) fs = args[i].slice(2);
          else rest.push(args[i]);
        }
        const program = rest.shift() ?? "";
        const m = program.match(/^\s*\{\s*print\s+(.+?)\s*;?\s*\}\s*$/);
        if (!m) {
          err.push("awk: this lab's awk only supports programs like '{print $1}' or '{print $1, $3}'");
          return ok("");
        }
        const cols = m[1].split(/\s*,\s*/).map((c) => c.trim());
        const lines = toLines(inputs(rest) ?? "").map((line) => {
          const fields = fs ? line.split(fs) : line.trim().split(/\s+/);
          return cols
            .map((c) => {
              if (c === "$0") return line;
              const n = c.match(/^\$(\d+)$/);
              if (n) return fields[parseInt(n[1], 10) - 1] ?? "";
              if (c === "$NF") return fields[fields.length - 1] ?? "";
              return c.replace(/^"|"$/g, "");
            })
            .join(" ");
        });
        return ok(lines.join("\n"));
      }

      case "tr": {
        const { flags, rest } = parseFlags(args);
        const text = stdin ?? "";
        if (flags.has("d")) {
          const del = new Set(expandTrSet(rest[0] ?? ""));
          return ok([...text].filter((c) => !del.has(c)).join(""));
        }
        if (rest.length < 2) {
          err.push("tr: missing operand");
          return ok("");
        }
        const from = expandTrSet(rest[0]);
        const to = expandTrSet(rest[1]);
        const map = new Map<string, string>();
        for (let i = 0; i < from.length; i++) map.set(from[i], to[Math.min(i, to.length - 1)]);
        return ok([...text].map((c) => map.get(c) ?? c).join(""));
      }

      case "base64": {
        const { flags, rest } = parseFlags(args);
        const text = inputs(rest) ?? "";
        if (flags.has("d") || flags.has("decode")) {
          try {
            return ok(b64ToUtf8(text));
          } catch {
            err.push("base64: invalid input");
            return ok("");
          }
        }
        return ok(utf8ToB64(text).replace(/(.{76})/g, "$1\n"));
      }

      case "rev":
        return ok(
          toLines(inputs(args) ?? "")
            .map((l) => [...l].reverse().join(""))
            .join("\n"),
        );

      case "echo": {
        const words = args[0] === "-n" ? args.slice(1) : args;
        return ok(words.join(" "));
      }

      case "whoami":
        return ok(this.scenario.user);
      case "id":
        return ok(`uid=1000(${this.scenario.user}) gid=1000(${this.scenario.user}) groups=1000(${this.scenario.user})`);
      case "hostname":
        return ok(this.scenario.host);
      case "uname":
        return ok(args.includes("-a") ? `Linux ${this.scenario.host} 6.8.0-lab #1 SMP x86_64 GNU/Linux` : "Linux");
      case "date":
        return ok("Thu Dec 18 09:00:00 UTC 2025");

      case "file": {
        const out = args.map((p) => {
          const n = this.node(this.resolve(p));
          if (!n) return `${p}: cannot open \`${p}' (No such file or directory)`;
          if (n.type === "dir") return `${p}: directory`;
          if (/^[A-Za-z0-9+/=\s]+$/.test(n.content) && n.content.trim().length > 12) return `${p}: ASCII text (looks like base64)`;
          return `${p}: ASCII text`;
        });
        return ok(out.join("\n"));
      }

      case "history":
        return ok(this.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join("\n"));

      case "clear":
        return ok("", { clear: true });

      case "hint":
        return ok("", { hint: true });

      case "submit":
        if (!args.length) {
          err.push("usage: submit FLAG{...}");
          return ok("");
        }
        return ok("", { submitted: args.join(" ") });

      case "sudo":
        return ok(`${this.scenario.user} is not in the sudoers file.  This incident will be reported.`);

      case "rm":
      case "mv":
      case "cp":
      case "touch":
      case "mkdir":
      case "chmod":
      case "chown":
      case "nano":
      case "vim":
      case "vi":
        err.push(`${cmd}: read-only file system (this lab is look, don't touch)`);
        return ok("");

      case "ssh":
      case "curl":
      case "wget":
      case "ping":
      case "nc":
        err.push(`${cmd}: network access is disabled in this lab`);
        return ok("");

      case "exit":
        return ok("There is no escape. (Just kidding, but you need the flag first.)");

      default:
        err.push(`bash: ${cmd}: command not found`);
        return ok("");
    }
  }

  private longLine(name: string, n: FsNode, tty: boolean) {
    const perms = n.type === "dir" ? (n.restricted ? "drwx------" : "drwxr-xr-x") : n.restricted ? "-rw-------" : "-rw-r--r--";
    const owner = n.restricted ? "root" : this.scenario.user;
    const shown = tty && n.type === "dir" ? C.blue(name) : name;
    return `${perms} 1 ${owner.padEnd(8)} ${owner.padEnd(8)} ${String(sizeOf(n)).padStart(6)} Dec 18 09:00 ${shown}`;
  }

  private walk(
    d: DirNode,
    base: string,
    visit: (path: string, node: FsNode) => void,
    denied?: (path: string) => void,
    visitDirs = false,
  ) {
    for (const name of Object.keys(d.children).sort()) {
      const child = d.children[name];
      const path = `${base}/${name}`;
      if (child.type === "dir") {
        if (visitDirs) visit(path, child);
        if (child.restricted) denied?.(path);
        else this.walk(child, path, visit, denied, visitDirs);
      } else visit(path, child);
    }
  }
}
