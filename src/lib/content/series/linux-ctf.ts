import type { Series } from "../types";

export const linuxCtf: Series = {
  slug: "linux-ctf-essentials",
  title: "Linux & CTF Essentials",
  tagline: "Get comfortable on the command line by hunting real flags.",
  description:
    "Every security role starts at a shell prompt. This series drops you into live terminal challenges: navigate a filesystem, hunt through thousands of log lines, peel back encodings and investigate a brute-force attack. You'll pick up the commands that matter the same way most people learn them: by needing them.",
  topic: "cyber",
  difficulty: "Beginner",
  skills: ["Filesystem navigation", "grep & find", "Pipes", "Encoding", "Log analysis"],
  episodes: [
    {
      slug: "finding-your-way-around",
      title: "Finding Your Way Around",
      summary: "ls, cd, cat and the dotfiles hiding in plain sight.",
      duration: "8:30",
      notes: `
Linux organizes everything as a single tree starting at \`/\`. Your **home directory** (\`~\`) is where you land.

## Core commands

| Command | Does |
| --- | --- |
| \`pwd\` | Print the current directory |
| \`ls\` | List files (\`-a\` shows hidden, \`-l\` shows details) |
| \`cd dir\` | Change directory (\`cd ..\` goes up, \`cd ~\` goes home) |
| \`cat file\` | Print a file's contents |

## Hidden files

Any file or directory whose name starts with a **dot** (\`.bashrc\`, \`.ssh/\`) is hidden from a plain \`ls\`. Hidden doesn't mean protected: it's a display convention. Attackers and defenders both check dotfiles first, because that's where configs, keys and shell history live.

> **Pro tip:** press **Tab** to autocomplete file names and **↑** to recall previous commands.

Your mission: find the flag on this machine and submit it with \`submit FLAG{...}\`.
`,
      blocks: [{ type: "lab", id: "term-basics" }],
    },
    {
      slug: "grep-and-find",
      title: "Searching Like a Pro: grep & find",
      summary: "When there are 6,000 log lines, you don't read. You search.",
      duration: "10:12",
      notes: `
## grep: search inside files

\`\`\`
grep "error" app.log          # lines containing "error"
grep -i "error" app.log       # case-insensitive
grep -r "FLAG{" /var/log      # recursive through a directory
grep -n "timeout" app.log     # show line numbers
grep -v "DEBUG" app.log       # invert: lines NOT matching
grep -c "500" access.log      # count matching lines
\`\`\`

## find: search for files

\`\`\`
find /var -name "*.log"       # by name (glob)
find . -type d                # only directories
\`\`\`

## Pipes

The pipe \`|\` sends one command's output into the next command's input. That's the Unix philosophy: small tools, composed.

\`\`\`
grep -r "FLAG{" /var/log | grep payments
cat app.log | grep ERROR | wc -l
\`\`\`

Beware of **decoys**. The real flag was logged by the **payments** service.
`,
      blocks: [{ type: "lab", id: "term-grep" }],
    },
    {
      slug: "encodings",
      title: "Encodings Are Not Encryption",
      summary: "Base64, ROT13 and hex hide nothing. Learn to recognise them and reverse them on sight.",
      duration: "9:05",
      notes: `
**Encoding** transforms data into another format for compatibility. It needs **no key**, so anyone can reverse it. **Encryption** needs a secret key. Confusing the two is a classic security mistake ("we base64'd the passwords!").

## Spot them on sight

| Encoding | Tell-tale signs | Example |
| --- | --- | --- |
| Base64 | A–Z, a–z, 0–9, \`+\`, \`/\`, often ends in \`=\` or \`==\` | \`aGVsbG8=\` |
| Hex | Only 0–9 and a–f, even length | \`68656c6c6f\` |
| ROT13 | Looks like gibberish words, keeps spaces & punctuation | \`uryyb\` |

## Decoding on the command line

\`\`\`
echo aGVsbG8= | base64 -d
cat msg.txt | base64 -d | base64 -d     # layered encoding
cat note.txt | tr 'A-Za-z' 'N-ZA-Mn-za-m' # ROT13
\`\`\`

CTFs (and real malware) love stacking encodings. Keep decoding until it's readable.
`,
      blocks: [
        { type: "lab", id: "term-encoding" },
        {
          type: "quiz",
          id: "linux-encoding-quiz",
          questions: [
            {
              q: "A developer stores API keys in the database as base64 'for security'. What's the problem?",
              options: [
                "Nothing, base64 is secure",
                "Base64 is reversible by anyone without a key. It provides zero confidentiality",
                "Base64 strings are too long",
                "It should be base32",
              ],
              answer: 1,
              explain: "Encoding is not encryption. Use proper encryption (or better, a secrets manager), and hash anything you only need to verify.",
            },
            {
              q: "Which string is most likely base64?",
              options: ["68656c6c6f", "U2VjcmV0IG1lc3NhZ2U=", "Uryyb jbeyq", "01101000"],
              answer: 1,
              explain: "Mixed case, digits and trailing '=' padding are classic base64. The others are hex, ROT13 and binary.",
            },
          ],
        },
      ],
    },
    {
      slug: "log-forensics",
      title: "Log Forensics: Catching a Brute-Force Attack",
      summary: "Turn auth.log into answers with grep, cut, sort and uniq, then automate the detection in code.",
      duration: "16:40",
      notes: `
\`/var/log/auth.log\` records every SSH login attempt. During a brute-force attack it fills with lines like:

\`\`\`
Dec 18 03:14:07 web01 sshd[2231]: Failed password for root from 203.0.113.9 port 52344 ssh2
Dec 18 03:14:09 web01 sshd[2231]: Failed password for invalid user admin from 203.0.113.9 port 52350 ssh2
\`\`\`

## The analyst's pipeline

\`\`\`
grep "Failed password" auth.log \\
  | grep -oE "[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+" \\
  | sort | uniq -c | sort -nr | head
\`\`\`

- \`grep -o\` prints **only the matching part** (the IP address)
- \`sort | uniq -c\` counts occurrences (uniq only merges *adjacent* duplicates, so sort first)
- \`sort -nr\` sorts numerically, highest first

Watch out: "invalid user" lines have extra words, so \`cut -d' ' -f11\` gives the wrong field on those. That's why the regex approach is more robust.

## The question that matters

Many failures are noise, because the internet scans everything. What matters is: **did the attacker ever succeed?** Search for \`Accepted\` from the attacking IP.

Answer format: \`FLAG{<attacker-ip>_<username>}\`
`,
      blocks: [
        { type: "lab", id: "term-forensics" },
        {
          type: "code",
          id: "linux-detect-bruteforce",
          title: "Automate it: brute-force detector",
          prompt:
            "Implement `detect(lines, threshold)`. Count 'Failed password' lines per source IP. Return an array of `{ ip, failures, compromised }` for every IP with failures >= threshold, where `compromised` is true if there is any 'Accepted' line from that IP. Sort by failures, highest first.",
          starter: `function detect(lines, threshold) {
  const ipRe = /from (\\d+\\.\\d+\\.\\d+\\.\\d+)/;
  // TODO
}
`,
          tests: [
            {
              name: "flags the attacker",
              code: `const log = [
  "sshd[1]: Failed password for root from 10.0.0.5 port 1 ssh2",
  "sshd[1]: Failed password for invalid user admin from 10.0.0.5 port 2 ssh2",
  "sshd[1]: Failed password for root from 10.0.0.5 port 3 ssh2",
  "sshd[2]: Failed password for bob from 10.0.0.9 port 4 ssh2",
  "sshd[3]: Accepted password for svc from 10.0.0.5 port 5 ssh2",
];
assertEqual(detect(log, 3), [{ ip: "10.0.0.5", failures: 3, compromised: true }])`,
            },
            {
              name: "sorts by failures and handles no success",
              code: `const log = [
  "Failed password for a from 1.1.1.1 port 1",
  "Failed password for a from 2.2.2.2 port 1",
  "Failed password for a from 2.2.2.2 port 1",
  "Accepted password for a from 3.3.3.3 port 1",
];
assertEqual(detect(log, 1), [
  { ip: "2.2.2.2", failures: 2, compromised: false },
  { ip: "1.1.1.1", failures: 1, compromised: false },
])`,
            },
            { name: "empty log", code: "assertEqual(detect([], 1), [])" },
          ],
          hints: [
            "Use a Map for failures and a Set for IPs with an Accepted line.",
            "line.match(ipRe)?.[1] extracts the IP.",
          ],
          solution: `function detect(lines, threshold) {
  const ipRe = /from (\\d+\\.\\d+\\.\\d+\\.\\d+)/;
  const failures = new Map();
  const accepted = new Set();
  for (const line of lines) {
    const ip = line.match(ipRe)?.[1];
    if (!ip) continue;
    if (line.includes("Failed password")) failures.set(ip, (failures.get(ip) ?? 0) + 1);
    if (line.includes("Accepted")) accepted.add(ip);
  }
  return [...failures]
    .filter(([, n]) => n >= threshold)
    .sort((a, b) => b[1] - a[1])
    .map(([ip, n]) => ({ ip, failures: n, compromised: accepted.has(ip) }));
}
`,
        },
      ],
    },
  ],
};
