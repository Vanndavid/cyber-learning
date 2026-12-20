import { dir, encodeB64, file, type Scenario } from "./shell";

/** Deterministic PRNG so generated logs are identical for every learner. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];
const pad = (n: number) => String(n).padStart(2, "0");
const rot13 = (s: string) =>
  s.replace(/[a-z]/gi, (c) => {
    const b = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });

function baseSystem(user: string, host: string, extra: Record<string, ReturnType<typeof dir>> = {}) {
  return {
    etc: dir({
      hostname: file(host + "\n"),
      passwd: file(
        [
          "root:x:0:0:root:/root:/bin/bash",
          "daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin",
          "www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
          "sshd:x:110:65534::/run/sshd:/usr/sbin/nologin",
          `${user}:x:1000:1000:${user}:/home/${user}:/bin/bash`,
          "backup:x:34:34:backup:/var/backups:/bin/bash",
        ].join("\n") + "\n",
      ),
      shadow: file("", true),
      "os-release": file('NAME="LabOS"\nVERSION="24.04 LTS"\n'),
    }),
    root: dir({ "flag.txt": file("Nice try. Root's files are off limits.\n") }, true),
    tmp: dir(),
    usr: dir({ bin: dir(), share: dir() }),
    ...extra,
  };
}

// ---------------------------------------------------------------------------
export function basicsScenario(): Scenario {
  const user = "recruit";
  return {
    id: "term-basics",
    user,
    host: "academy",
    home: `/home/${user}`,
    flag: "FLAG{d0tfiles_are_not_hidd3n}",
    motd: [
      "Welcome to LabOS 24.04 LTS (training environment)",
      "",
      "  Type `help` to list commands, `hint` if you get stuck.",
      "  Start by reading README.txt in your home directory.",
      "",
    ],
    hints: [
      "Start with `ls`, then `cat README.txt`.",
      "Hidden files start with a dot. Run `ls -a` in your home directory.",
      "`cat .bash_history` shows what the last person on this account did.",
      "Hidden directories can contain more hidden directories. `cd .cache` then `ls -a`.",
    ],
    root: dir({
      ...baseSystem(user, "academy"),
      home: dir({
        [user]: dir({
          "README.txt": file(
            [
              "Welcome, recruit.",
              "",
              "Your first mission: a flag is hidden somewhere in your home directory.",
              "",
              "Field notes:",
              "  * `ls` lists files. Some files only show up if you ask nicely.",
              "  * `cd <dir>` moves around, `cd ..` goes up, `cat <file>` reads a file.",
              "  * The previous owner of this account was... careless.",
              "",
              "When you find it, run:  submit FLAG{...}",
              "",
            ].join("\n"),
          ),
          notes: dir({
            "todo.txt": file("- learn ls, cd, cat\n- stop hiding things in dot-directories (nobody will ever look there, right?)\n"),
            "shopping.txt": file("coffee\nmore coffee\nenergy drinks\n"),
          }),
          projects: dir({
            website: dir({ "index.html": file("<h1>Under construction</h1>\n") }),
          }),
          ".profile": file("# ~/.profile: executed by the login shell\nexport PATH=$PATH:$HOME/bin\n"),
          ".bashrc": file("alias ll='ls -la'\nexport EDITOR=nano\n"),
          ".bash_history": file("ls\ncd .cache\nmkdir .stash\nmv ~/flag.txt .stash/\nls\nclear\nexit\n"),
          ".cache": dir({
            thumbnails: dir(),
            ".stash": dir({
              "flag.txt": file("FLAG{d0tfiles_are_not_hidd3n}\n"),
            }),
          }),
        }),
      }),
      var: dir({ log: dir({ "syslog": file("Dec 18 09:00:00 academy systemd[1]: Started Training Environment.\n") }) }),
    }),
  };
}

// ---------------------------------------------------------------------------
export function grepScenario(): Scenario {
  const user = "analyst";
  const r = rng(4471);
  const services: Record<string, string[]> = {
    auth: ["user login ok uid=%n", "token refreshed uid=%n", "password reset requested uid=%n", "mfa challenge passed uid=%n"],
    payments: ["charge created amount=%n cents", "refund issued id=re_%n", "webhook delivered id=evt_%n", "card declined code=insufficient_funds"],
    search: ["query took %nms", "index rebuilt shards=%n", "cache miss key=q:%n", "slow query warning %nms"],
    cart: ["item added sku=%n", "cart abandoned session=%n", "checkout started session=%n", "coupon rejected code=SAVE%n"],
    email: ["queued message id=%n", "bounce from mx id=%n", "template rendered welcome_v%n", "smtp retry attempt=%n"],
    inventory: ["stock sync ok items=%n", "low stock sku=%n", "warehouse ping %nms", "reservation expired sku=%n"],
  };
  const levels = ["INFO", "INFO", "INFO", "DEBUG", "DEBUG", "WARN", "ERROR"];
  const plants: Record<number, string> = {
    7: "WARN [search] debug token left in logs: FLAG{n0t_th3_fl4g_y0u_are_l00king_for}",
    15: "INFO [email] test message body: FLAG{decoy_decoy_decoy}",
    19: "ERROR [payments] webhook signing secret leaked in exception: FLAG{gr3p_and_pip3s_ftw}",
    22: "DEBUG [cart] FLAG{st1ll_not_it_keep_g0ing}",
  };
  const logs: Record<string, ReturnType<typeof file>> = {};
  for (let f = 1; f <= 30; f++) {
    const lines: string[] = [];
    const plantAt = Math.floor(r() * 150) + 15;
    for (let i = 0; i < 180; i++) {
      const ts = `2025-12-${pad(17 + Math.floor(f / 16))}T${pad(Math.floor(i / 8) % 24)}:${pad(Math.floor(r() * 60))}:${pad(Math.floor(r() * 60))}Z`;
      if (plants[f] && i === plantAt) {
        lines.push(`${ts} ${plants[f]}`);
        continue;
      }
      const svc = pick(r, Object.keys(services));
      const msg = pick(r, services[svc]).replace("%n", String(Math.floor(r() * 9000) + 100));
      lines.push(`${ts} ${pick(r, levels)} [${svc}] ${msg}`);
    }
    logs[`app-${pad(f)}.log`] = file(lines.join("\n") + "\n");
  }
  return {
    id: "term-grep",
    user,
    host: "logserver",
    home: `/home/${user}`,
    flag: "FLAG{gr3p_and_pip3s_ftw}",
    motd: ["LabOS 24.04 LTS · logserver", "", "  New ticket assigned to you. See ~/README.txt", ""],
    hints: [
      "`cat ~/README.txt`, then look in /var/log/app with `ls`.",
      "Search every file at once: `grep -r \"FLAG{\" /var/log/app`",
      "There are decoys. Pipe the results into a second grep: `... | grep payments`",
    ],
    root: dir({
      ...baseSystem(user, "logserver"),
      home: dir({
        [user]: dir({
          "README.txt": file(
            [
              "INCIDENT TICKET #4471",
              "",
              "One of our services leaked a secret into the application logs under /var/log/app/.",
              "There are 30 log files, 5,400 lines in total. Do not read them by hand.",
              "",
              "Intel: several fake flags were planted as decoys.",
              "The real one was logged by the 'payments' service.",
              "",
              "Useful: grep -r, grep -i, find, pipes (|), wc -l",
              "Submit with: submit FLAG{...}",
              "",
            ].join("\n"),
          ),
        }),
      }),
      var: dir({
        log: dir({
          app: dir(logs),
          "syslog": file("Dec 18 09:00:00 logserver systemd[1]: Started app log shipper.\n"),
        }),
      }),
      opt: dir({ payments: dir({ "config.yml": file("service: payments\nlog_level: error\nlog_path: /var/log/app/\n") }) }),
    }),
  };
}

// ---------------------------------------------------------------------------
export function encodingScenario(): Scenario {
  const user = "agent";
  const flag = "FLAG{enc0ding_is_n0t_encrypti0n}";
  const msg1 = encodeB64(
    "Message 1 decoded. Nice work!\nMessage 2 uses ROT13: every letter is shifted 13 places.\nHint: tr 'A-Za-z' 'N-ZA-Mn-za-m'\n",
  );
  const msg2 = rot13(
    "Message 2 decoded. The final message was base64-encoded TWICE, and then the whole string was reversed.\nUndo it in the opposite order: rev first, then base64 -d, then base64 -d again.\n",
  );
  const msg3 = [...encodeB64(encodeB64(flag))].reverse().join("");
  return {
    id: "term-encoding",
    user,
    host: "listening-post",
    home: `/home/${user}`,
    flag,
    motd: ["LabOS 24.04 LTS · listening-post", "", "  Three messages intercepted. Briefing in ~/README.txt", ""],
    hints: [
      "`cat intercepted/msg1.txt`. Letters, digits and a trailing `=` usually mean base64. Try `cat intercepted/msg1.txt | base64 -d`",
      "ROT13: `cat intercepted/msg2.txt | tr 'A-Za-z' 'N-ZA-Mn-za-m'`",
      "Chain it: `cat intercepted/msg3.txt | rev | base64 -d | base64 -d`",
    ],
    root: dir({
      ...baseSystem(user, "listening-post"),
      home: dir({
        [user]: dir({
          "README.txt": file(
            [
              "BRIEFING",
              "",
              "We intercepted three messages from a suspect's machine. Each is wrapped in some encoding.",
              "None of this is encryption: no key is needed. Recognise the encoding, reverse it.",
              "",
              "  intercepted/msg1.txt   <- start here",
              "",
              "Tools: base64 -d, tr, rev, and pipes (|)",
              "Submit with: submit FLAG{...}",
              "",
            ].join("\n"),
          ),
          intercepted: dir({
            "msg1.txt": file(msg1 + "\n"),
            "msg2.txt": file(msg2),
            "msg3.txt": file(msg3 + "\n"),
          }),
        }),
      }),
      var: dir({ log: dir() }),
    }),
  };
}

// ---------------------------------------------------------------------------
export function forensicsScenario(): Scenario {
  const user = "analyst";
  const r = rng(2025);
  type Ev = { t: number; line: string };
  const events: Ev[] = [];
  const stamp = (t: number) => {
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    return `Dec 18 ${pad(h)}:${pad(m)}:${pad(s)}`;
  };
  const pid = () => 1000 + Math.floor(r() * 9000);
  const port = () => 30000 + Math.floor(r() * 30000);
  const add = (t: number, msg: string) => events.push({ t, line: `${stamp(t)} web01 ${msg}` });

  const users = ["root", "admin", "test", "oracle", "ubuntu", "backup", "postgres", "git", "user", "pi"];
  const valid = new Set(["root", "backup", "ubuntu"]);
  const brute = (ip: string, count: number, start: number, span: number) => {
    for (let i = 0; i < count; i++) {
      const t = start + Math.floor((i / count) * span) + Math.floor(r() * 5);
      const u = pick(r, users);
      const p = pid();
      const pt = port();
      if (valid.has(u)) add(t, `sshd[${p}]: Failed password for ${u} from ${ip} port ${pt} ssh2`);
      else {
        add(t, `sshd[${p}]: Invalid user ${u} from ${ip} port ${pt}`);
        add(t + 1, `sshd[${p}]: Failed password for invalid user ${u} from ${ip} port ${pt} ssh2`);
      }
    }
  };

  // The real attacker: slow and persistent, eventually succeeds.
  brute("203.0.113.77", 187, 2 * 3600 + 5 * 60, 7100);
  add(4 * 3600 + 2 * 60 + 51, `sshd[9120]: Accepted password for backup from 203.0.113.77 port 51922 ssh2`);
  add(4 * 3600 + 2 * 60 + 51, `sshd[9120]: pam_unix(sshd:session): session opened for user backup(uid=34) by (uid=0)`);
  add(4 * 3600 + 9 * 60 + 3, `sshd[9120]: Disconnected from user backup 203.0.113.77 port 51922`);
  // Noisy scanner, never succeeds.
  brute("203.0.113.9", 64, 1 * 3600, 1500);
  brute("198.51.100.23", 12, 3 * 3600, 900);
  brute("192.0.2.140", 4, 5 * 3600, 300);
  // Legit activity.
  for (let i = 0; i < 6; i++) {
    const t = Math.floor(r() * 6 * 3600);
    const p = pid();
    add(t, `sshd[${p}]: Accepted publickey for deploy from 198.51.100.7 port ${port()} ssh2: ED25519 SHA256:q8Yt3cK0`);
    add(t + 1, `sshd[${p}]: pam_unix(sshd:session): session opened for user deploy(uid=1001) by (uid=0)`);
  }
  add(1 * 3600 + 15 * 60, `sshd[2210]: Failed password for alice from 192.0.2.10 port 50122 ssh2`);
  add(1 * 3600 + 15 * 60 + 9, `sshd[2210]: Accepted password for alice from 192.0.2.10 port 50122 ssh2`);
  for (let t = 0; t < 6 * 3600; t += 600) {
    add(t + 1, `CRON[${pid()}]: pam_unix(cron:session): session opened for user root(uid=0) by (uid=0)`);
  }
  events.sort((a, b) => a.t - b.t);

  return {
    id: "term-forensics",
    user,
    host: "web01",
    home: `/home/${user}`,
    flag: "FLAG{203.0.113.77_backup}",
    motd: ["LabOS 24.04 LTS · web01", "", "  ALERT: spike in SSH authentication failures overnight. See ~/README.txt", ""],
    hints: [
      "Start with `grep \"Failed password\" /var/log/auth.log | wc -l` to size the problem.",
      "Extract just the IPs: `grep \"Failed password\" /var/log/auth.log | grep -oE \"[0-9]+(\\.[0-9]+){3}\"`",
      "Count them: append `| sort | uniq -c | sort -nr | head`",
      "Did the top IP ever get in? `grep Accepted /var/log/auth.log | grep <ip>`",
    ],
    root: dir({
      ...baseSystem(user, "web01"),
      home: dir({
        [user]: dir({
          "README.txt": file(
            [
              "SECURITY ALERT · web01",
              "",
              "Monitoring flagged a spike in SSH authentication failures overnight.",
              "",
              "Your job:",
              "  1. Identify the IP address with the most failed password attempts.",
              "  2. Determine whether that attacker ever logged in successfully, and as which user.",
              "",
              "Evidence:      /var/log/auth.log",
              "Answer format: FLAG{<ip>_<username>}     e.g. FLAG{10.0.0.1_bob}",
              "Submit with:   submit FLAG{...}",
              "",
            ].join("\n"),
          ),
        }),
      }),
      var: dir({
        log: dir({
          "auth.log": file(events.map((e) => e.line).join("\n") + "\n"),
          syslog: file("Dec 18 00:00:01 web01 systemd[1]: Starting Daily apt upgrade and clean activities...\n"),
        }),
      }),
    }),
  };
}
