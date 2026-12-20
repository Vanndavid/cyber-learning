import type { Series } from "../types";

export const webHacking: Series = {
  slug: "web-hacking-fundamentals",
  title: "Web Hacking Fundamentals",
  tagline: "SQL injection, XSS and broken auth, exploited for real and then fixed.",
  description:
    "Learn the vulnerabilities behind most real-world breaches by exploiting them in safe, in-browser labs. You'll bypass a login against a real SQL database, pop XSS through filters and forge JSON Web Tokens. Every attack is paired with the fix.",
  topic: "cyber",
  difficulty: "Intermediate",
  skills: ["SQL injection", "Cross-site scripting", "JWT attacks", "Secure coding"],
  episodes: [
    {
      slug: "how-the-web-trusts-input",
      title: "How the Web Trusts Input",
      summary: "The single root cause behind injection bugs: mixing code and data.",
      duration: "10:30",
      notes: `
Nearly every injection vulnerability, from SQL injection and XSS to command injection and prompt injection, has the same root cause:

> **Untrusted data is concatenated into something that gets interpreted as code.**

\`\`\`js
// SQL: data becomes part of the query language
db.query("SELECT * FROM users WHERE name = '" + name + "'")

// HTML: data becomes part of the page's markup and scripts
el.innerHTML = "<p>" + comment + "</p>"

// Shell: data becomes part of a command
exec("ping " + host)
\`\`\`

## The fix pattern

Keep code and data in **separate channels**:

| Context | Vulnerable | Safe |
| --- | --- | --- |
| SQL | String concatenation | Parameterized queries / prepared statements |
| HTML | \`innerHTML\` with user data | \`textContent\`, auto-escaping templates, sanitizers |
| Shell | \`exec(string)\` | \`execFile(cmd, [args])\`, no shell |

Input validation (allowlists, types, lengths) adds a second layer, but **output encoding for the right context** is the primary defense.
`,
      blocks: [
        {
          type: "quiz",
          id: "web-trust-quiz",
          questions: [
            {
              q: "What is the most effective defense against SQL injection?",
              options: [
                "Escaping single quotes with a regex",
                "Parameterized queries (prepared statements)",
                "A web application firewall",
                "Hiding error messages",
              ],
              answer: 1,
              explain: "Parameters are sent separately from the SQL text, so data can never change the query's structure. The other options are bypassable extra layers.",
            },
            {
              q: "Which line is vulnerable to command injection?",
              options: [
                "execFile('ping', ['-c', '1', host])",
                "exec(`ping -c 1 ${host}`)",
                "Both are equally vulnerable",
                "Neither",
              ],
              answer: 1,
              explain: "exec() runs the string through a shell, so `8.8.8.8; rm -rf /` works. execFile passes arguments directly with no shell parsing.",
            },
          ],
        },
      ],
    },
    {
      slug: "sql-injection",
      title: "SQL Injection",
      summary: "Bypass a login and dump a hidden table, against a real SQLite database running in your browser.",
      duration: "17:15",
      notes: `
The lab below runs a **real SQLite database** (compiled to WebAssembly) in your browser. The app builds its queries by string concatenation, just like countless real breaches.

## Login bypass

The login query looks like:

\`\`\`sql
SELECT * FROM users WHERE username = '<input>' AND password = '<input>'
\`\`\`

If you type a single quote, you **close the string early** and start writing SQL yourself. The \`--\` sequence starts a comment, which discards the rest of the query (including the password check).

## UNION-based extraction

\`UNION SELECT\` appends rows from *another query* to the results. The rules:

1. Your injected SELECT must return the **same number of columns** as the original.
2. Column types should be compatible.
3. You need to know table names. SQLite lists them in \`sqlite_master\`.

\`\`\`sql
' UNION SELECT name, sql FROM sqlite_master --
\`\`\`

## The fix

\`\`\`js
db.prepare("SELECT * FROM users WHERE username = ? AND password = ?")
  .get(username, password)
\`\`\`

Toggle **Patched mode** in the lab to see the same payloads fail against parameterized queries.
`,
      blocks: [{ type: "lab", id: "sql-injection" }],
    },
    {
      slug: "xss",
      title: "Cross-Site Scripting (XSS)",
      summary: "Make the browser run your JavaScript on someone else's page, then learn context-aware encoding.",
      duration: "15:48",
      notes: `
**XSS** happens when an attacker's input is rendered as HTML or JavaScript in another user's browser. Their script then runs with the victim's session: it can read the page, make requests as the victim and steal tokens stored in JavaScript-accessible places.

## Types

- **Reflected:** the payload comes from the request (URL, form) and is echoed straight back.
- **Stored:** the payload is saved (a comment, a profile) and served to every visitor.
- **DOM-based:** client-side JS writes attacker-controlled data into the DOM.

## Why filters fail

Blocking \`<script>\` is not enough. HTML has dozens of ways to run JS:

\`\`\`html
<img src=x onerror=alert(1)>
<svg onload=alert(1)>
<a href="javascript:alert(1)">click</a>
\`\`\`

And the **context** matters. Inside an attribute, you don't need \`<\` at all. You just close the quote.

## The real fix

1. **Context-aware output encoding:** HTML-escape in HTML bodies, attribute-escape in attributes, and never put user data into raw script blocks.
2. Use frameworks that escape by default (React escapes \`{text}\`; \`dangerouslySetInnerHTML\` is named that way for a reason).
3. Add a **Content Security Policy** as defense in depth.
4. Use \`HttpOnly\` cookies so scripts can't read session tokens.
`,
      blocks: [
        { type: "lab", id: "xss" },
        {
          type: "code",
          id: "web-escape-html",
          title: "Write an HTML escaper",
          prompt:
            "Implement `escapeHtml(str)`, which replaces & < > \" and ' with their HTML entities (&amp; &lt; &gt; &quot; &#39;). Order matters: don't double-escape!",
          starter: `function escapeHtml(str) {
  // TODO
}
`,
          tests: [
            { name: "escapes tags", code: "assertEqual(escapeHtml('<script>'), '&lt;script&gt;')" },
            { name: "escapes quotes", code: `assertEqual(escapeHtml('" onerror="x'), '&quot; onerror=&quot;x')` },
            { name: "escapes single quotes", code: `assertEqual(escapeHtml("it's"), 'it&#39;s')` },
            { name: "ampersand first (no double escaping)", code: "assertEqual(escapeHtml('a & <b>'), 'a &amp; &lt;b&gt;')" },
            { name: "neutralizes the img payload", code: "assert(!escapeHtml('<img src=x onerror=alert(1)>').includes('<'), 'no raw < allowed')" },
          ],
          hints: ["Replace & first, otherwise &lt; becomes &amp;lt;", "str.replace(/&/g, '&amp;') and so on"],
          solution: `function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
`,
        },
      ],
    },
    {
      slug: "broken-auth-jwt",
      title: "Broken Authentication & JWTs",
      summary: "Decode, tamper with and forge JSON Web Tokens: alg=none and weak secrets.",
      duration: "16:22",
      notes: `
A **JSON Web Token** has three base64url parts separated by dots:

\`\`\`
header.payload.signature
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJndWVzdCJ9.Xz3...
\`\`\`

- **Header:** algorithm, e.g. \`{"alg":"HS256","typ":"JWT"}\`
- **Payload:** claims, e.g. \`{"sub":"guest","role":"user"}\`. These are **encoded, not encrypted**: anyone can read them.
- **Signature:** HMAC or RSA/ECDSA over \`header.payload\`. This is the only thing stopping tampering.

## Classic JWT vulnerabilities

1. **\`alg: none\`:** some libraries accepted unsigned tokens if the header said so.
2. **Weak HMAC secrets:** HS256 with secrets like \`secret123\` can be brute-forced offline from a single captured token.
3. **Algorithm confusion:** a server expecting RS256 is tricked into verifying with HS256, using the *public key* as the HMAC secret.
4. **No expiry / no revocation**

## Defenses

- Pin the expected algorithm server-side and never trust the header's \`alg\`.
- Use long, random secrets (256+ bits) or asymmetric keys.
- Set short expiries and validate \`exp\`, \`aud\` and \`iss\`.
- Don't put sensitive data in the payload.
`,
      blocks: [{ type: "lab", id: "jwt" }],
    },
  ],
};
