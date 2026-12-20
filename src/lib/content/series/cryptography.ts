import type { Series } from "../types";

export const cryptography: Series = {
  slug: "practical-cryptography",
  title: "Practical Cryptography",
  tagline: "Break old ciphers, crack weak hashes, and learn what modern crypto actually guarantees.",
  description:
    "Cryptography from an attacker's point of view. Break a Caesar cipher with frequency analysis, crack leaked password hashes with dictionary and rule-based attacks, and come away knowing which primitives to use (and never build) in real systems.",
  topic: "cyber",
  difficulty: "Beginner",
  skills: ["Frequency analysis", "Hashing", "Password cracking", "Symmetric & asymmetric crypto"],
  episodes: [
    {
      slug: "classical-ciphers",
      title: "Classical Ciphers & Frequency Analysis",
      summary: "The Caesar cipher, and the 9th-century technique that breaks it without the key.",
      duration: "11:20",
      notes: `
The **Caesar cipher** shifts each letter by a fixed amount: with shift 3, \`A→D\`, \`B→E\`, and so on. There are only 25 possible keys, so you could just try them all. But there's a more general attack.

## Frequency analysis

In English, letters aren't equally common: **E, T, A, O, I, N** dominate, while **Z, Q, X, J** are rare. A substitution cipher changes *which* letter appears but **not how often**. So:

1. Count letter frequencies in the ciphertext.
2. Match the peaks to English's peaks (the most common ciphertext letter is probably E).
3. Derive the shift.

The Arab polymath **Al-Kindi** described this in the 9th century. It breaks every simple substitution cipher.

## The lesson for modern crypto

A secure cipher must make ciphertext **indistinguishable from random**: no frequencies, no patterns. Modern ciphers like AES achieve this. Never invent your own.
`,
      blocks: [
        { type: "lab", id: "cipher" },
        {
          type: "code",
          id: "crypto-caesar",
          title: "Implement Caesar",
          prompt:
            "Implement `caesar(text, shift)`. Shift A–Z and a–z by `shift` positions (wrapping around and preserving case). Leave every other character unchanged. Negative shifts decrypt.",
          starter: `function caesar(text, shift) {
  // TODO
}
`,
          tests: [
            { name: "basic shift", code: "assertEqual(caesar('abc', 3), 'def')" },
            { name: "wraps around", code: "assertEqual(caesar('xyz', 3), 'abc')" },
            { name: "preserves case & punctuation", code: "assertEqual(caesar('Hello, World!', 13), 'Uryyb, Jbeyq!')" },
            { name: "negative shift decrypts", code: "assertEqual(caesar(caesar('Attack at dawn', 7), -7), 'Attack at dawn')" },
            { name: "large shifts", code: "assertEqual(caesar('a', 53), 'b')" },
          ],
          hints: [
            "For a letter with char code c and base 65 or 97: ((c - base + shift) % 26 + 26) % 26 + base",
            "text.replace(/[a-z]/gi, ch => ...)",
          ],
          solution: `function caesar(text, shift) {
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    const code = ch.charCodeAt(0) - base;
    return String.fromCharCode((((code + shift) % 26) + 26) % 26 + base);
  });
}
`,
        },
      ],
    },
    {
      slug: "hashing-and-passwords",
      title: "Hashing & Password Cracking",
      summary: "Why fast hashes are a gift to attackers, and what salts and slow hashes buy you.",
      duration: "14:10",
      notes: `
A **cryptographic hash** (SHA-256, for example) maps any input to a fixed-size fingerprint. It is:

- **Deterministic:** same input, same hash
- **One-way:** infeasible to reverse
- **Collision-resistant:** infeasible to find two inputs with the same hash

So why can attackers "crack" password hashes? They don't reverse them. They **guess**: hash candidate passwords and compare.

## Attacks

- **Dictionary:** try common passwords from leaks (rockyou.txt has about 14 million)
- **Rules:** mutate words: \`winter\` → \`Winter\`, \`Winter2024\`, \`W1nt3r!\`
- **Rainbow tables:** precomputed hash → password lookups

A GPU can compute **billions of SHA-256 hashes per second**. Fast is bad here.

## Proper password storage

1. **Salt:** a unique random value per user, hashed with the password. It defeats rainbow tables and makes identical passwords produce different hashes.
2. **Slow, memory-hard hashing:** **Argon2id**, scrypt or bcrypt, tuned to take about 100ms per guess. That turns billions of guesses per second into thousands.
3. Never SHA-256 or MD5 passwords directly.
`,
      blocks: [
        { type: "lab", id: "hash-cracking" },
        {
          type: "quiz",
          id: "crypto-hash-quiz",
          questions: [
            {
              q: "Two users have the password 'sunshine1'. With proper salting, their stored hashes are…",
              options: ["Identical", "Different", "Empty", "Reversible"],
              answer: 1,
              explain: "Each user gets a unique random salt, so identical passwords produce different hashes. An attacker must crack each one separately.",
            },
            {
              q: "Why is SHA-256 a poor choice for password storage?",
              options: [
                "It's broken",
                "It's designed to be fast, which lets attackers try billions of guesses per second",
                "It produces collisions easily",
                "It's not deterministic",
              ],
              answer: 1,
              explain: "SHA-256 is great for integrity, but for passwords you want deliberately slow, memory-hard functions like Argon2id.",
            },
          ],
        },
      ],
    },
    {
      slug: "symmetric-vs-asymmetric",
      title: "Symmetric vs Asymmetric Crypto",
      summary: "AES, RSA, Diffie–Hellman and how HTTPS combines them.",
      duration: "13:35",
      notes: `
## Symmetric encryption

One shared key encrypts and decrypts. It's **fast**, so it's used for bulk data.

- **AES-256-GCM** and **ChaCha20-Poly1305** are the modern defaults. Both are *authenticated* encryption, which detects tampering.
- The problem: **how do two parties agree on the key** over an insecure network?

## Asymmetric (public-key) crypto

Each party has a **key pair**: a public key anyone can know, and a private key kept secret.

- **Encryption:** encrypt with the recipient's public key, and only their private key decrypts.
- **Signatures:** sign with your private key, and anyone can verify with your public key.
- **Key exchange (Diffie–Hellman / ECDHE):** two parties derive a shared secret over a public channel.

It's much slower than symmetric crypto, so it's used to **set up** a session, not for bulk data.

## How HTTPS (TLS 1.3) combines them

1. Client and server do an **ECDHE** key exchange to derive a shared secret.
2. The server **signs** the handshake with its certificate's private key, which proves its identity. A certificate authority vouches for that certificate.
3. All further traffic is encrypted with **AES-GCM or ChaCha20** using keys derived from the shared secret.

Because the key exchange is ephemeral, stealing the server's private key later doesn't decrypt past traffic. That property is **forward secrecy**.

> **Golden rule:** use well-reviewed libraries (libsodium, your platform's crypto APIs). Never roll your own primitives or modes.
`,
      blocks: [
        {
          type: "quiz",
          id: "crypto-sym-asym-quiz",
          questions: [
            {
              q: "Why doesn't TLS encrypt all traffic with RSA directly?",
              options: [
                "RSA is insecure",
                "Asymmetric crypto is far slower, so it's used to establish keys and authenticate, then fast symmetric ciphers handle bulk data",
                "RSA can't encrypt text",
                "Browsers don't support RSA",
              ],
              answer: 1,
              explain: "Hybrid design: asymmetric for key agreement and identity, symmetric for speed.",
            },
            {
              q: "Alice wants to prove a message came from her. She should…",
              options: [
                "Encrypt it with Bob's public key",
                "Sign it with her private key",
                "Hash it with MD5",
                "Base64-encode it",
              ],
              answer: 1,
              explain: "Signatures use the signer's private key, and anyone can verify them with her public key.",
            },
            {
              q: "What does forward secrecy protect against?",
              options: [
                "Future server key compromise decrypting previously recorded traffic",
                "Phishing",
                "Weak passwords",
                "Expired certificates",
              ],
              answer: 0,
              explain: "With ephemeral key exchange, session keys are never derivable from the long-term private key.",
            },
          ],
        },
      ],
    },
  ],
};
