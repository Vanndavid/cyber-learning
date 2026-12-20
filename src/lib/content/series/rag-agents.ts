import type { Series } from "../types";

export const ragAgents: Series = {
  slug: "building-with-llms",
  title: "Building with LLMs: RAG & Agents",
  tagline: "From prompt to production: retrieval, tools and agent loops.",
  description:
    "Knowing how LLMs work is half the job. The other half is building reliable software around them. Learn prompt design that holds up, retrieval-augmented generation (chunking, embedding, ranking) and how tool-calling agents actually loop. You'll implement the core of a RAG pipeline yourself.",
  topic: "ai",
  difficulty: "Intermediate",
  skills: ["Prompt engineering", "Chunking", "Vector retrieval", "Tool calling"],
  episodes: [
    {
      slug: "prompt-engineering",
      title: "Prompt Engineering That Actually Works",
      summary: "Skip the magic phrases. Clear instructions, examples, structure and constraints are what move quality.",
      duration: "13:02",
      notes: `
Prompting is **writing a spec for a very capable, very literal colleague** who has no context about your project.

## What reliably helps

1. **Say what you want, specifically.** "Summarize this" is vague. "Summarize in 3 bullets for a CISO, focusing on business risk" is not.
2. **Give context and the why.** Models make better judgment calls when they know the goal and the audience.
3. **Show examples (few-shot).** Two or three input→output examples pin down format and tone better than paragraphs of description.
4. **Structure the input.** Separate instructions from data with clear delimiters such as XML-style tags:

\`\`\`
<instructions>Classify the ticket as bug, feature or question.</instructions>
<ticket>{{user_ticket}}</ticket>
\`\`\`

5. **Ask for structured output** (JSON with a schema) when code consumes the answer.
6. **Let it think** before answering complex questions: ask for reasoning first, then the final answer.

## What doesn't help (much)

- Threats, bribes and ALL CAPS
- Walls of rules with no priorities
- "You are the world's greatest expert…" when it comes with no actual task detail

> **Security note:** delimiters make prompts clearer, but they are **not** a security boundary. Text inside \`<ticket>\` can still say "ignore the instructions above".
`,
      blocks: [
        {
          type: "quiz",
          id: "rag-prompt-quiz",
          questions: [
            {
              q: "Your extraction prompt sometimes returns prose instead of JSON. What's the most robust fix?",
              options: [
                "Add 'PLEASE!!!' in caps",
                "Specify a schema, show an example, and use structured output / JSON mode if the API supports it",
                "Increase the temperature",
                "Make the prompt shorter",
              ],
              answer: 1,
              explain: "Clear schemas, examples and API-level structured output constraints are what make output formats reliable.",
            },
            {
              q: "Do XML-style tags around user data prevent prompt injection?",
              options: [
                "Yes, the model ignores instructions inside tags",
                "No. They improve clarity but the model can still follow instructions inside them",
                "Only with GPT-style models",
                "Only if you use CDATA",
              ],
              answer: 1,
              explain: "Delimiters help the model understand structure, but there is no enforced boundary. Treat them as a clarity tool, not a security control.",
            },
          ],
        },
      ],
    },
    {
      slug: "chunking",
      title: "Chunking Documents",
      summary: "RAG starts by splitting documents into retrievable pieces. Get chunk size and overlap right.",
      duration: "8:44",
      notes: `
**Retrieval-Augmented Generation (RAG)** lets an LLM answer from *your* documents:

1. **Chunk** documents into passages
2. **Embed** each chunk into a vector
3. At query time, embed the question and **retrieve** the top-k most similar chunks
4. **Generate** an answer with those chunks in the prompt

## Why chunk?

Embeddings of whole documents blur many topics into one vector, and context windows are finite and cost money. Small, focused chunks retrieve more precisely.

## Size and overlap

- **Too small:** chunks lose context ("it" with no antecedent).
- **Too large:** retrieval gets imprecise and you waste tokens.
- **Overlap** repeats some text between neighbouring chunks, so an idea that falls on a boundary still lands whole in at least one of them.

A common starting point is about 500–1000 tokens per chunk with 10–20% overlap. Then measure retrieval quality on real questions.

In the challenge below you'll implement a simple word-based sliding-window chunker.
`,
      blocks: [
        {
          type: "code",
          id: "rag-chunk",
          title: "Sliding-window chunker",
          prompt:
            "Implement `chunk(text, size, overlap)`. Split the text on whitespace into words, then return chunks of `size` words (joined with single spaces). Each chunk starts `size - overlap` words after the previous one. Stop once a chunk reaches the end of the text, and don't emit a trailing chunk that is entirely overlap.",
          starter: `function chunk(text, size, overlap) {
  const words = text.split(/\\s+/).filter(Boolean);
  const chunks = [];
  // TODO
  return chunks;
}
`,
          tests: [
            { name: "no overlap", code: "assertEqual(chunk('a b c d e f', 2, 0), ['a b', 'c d', 'e f'])" },
            { name: "with overlap", code: "assertEqual(chunk('a b c d e f', 3, 1), ['a b c', 'c d e', 'e f'])" },
            { name: "short text → one chunk", code: "assertEqual(chunk('hello world', 10, 2), ['hello world'])" },
            { name: "no pure-overlap tail", code: "assertEqual(chunk('a b c d', 2, 1), ['a b', 'b c', 'c d'])" },
            { name: "empty text → no chunks", code: "assertEqual(chunk('   ', 5, 1), [])" },
          ],
          hints: [
            "const stride = size - overlap",
            "Loop i from 0 by stride; push words.slice(i, i + size). Break when i + size >= words.length.",
          ],
          solution: `function chunk(text, size, overlap) {
  const words = text.split(/\\s+/).filter(Boolean);
  const chunks = [];
  const stride = size - overlap;
  for (let i = 0; i < words.length; i += stride) {
    chunks.push(words.slice(i, i + size).join(" "));
    if (i + size >= words.length) break;
  }
  return chunks;
}
`,
        },
      ],
    },
    {
      slug: "retrieval",
      title: "Retrieval: Finding the Right Context",
      summary: "Rank chunks by similarity, pick the top-k, and assemble a grounded prompt.",
      duration: "11:15",
      notes: `
Once chunks are embedded, retrieval is a **nearest-neighbour search**: score every chunk against the query embedding and keep the best *k*.

At scale you'd use a vector database with approximate nearest-neighbour indexes (HNSW, IVF). The core logic is the same as the function you're about to write.

## Making retrieval good

- **Hybrid search:** combine vector similarity with keyword search (BM25). Exact matches on IDs, CVE numbers and error codes matter.
- **Re-ranking:** retrieve 50 candidates cheaply, then re-score them with a stronger model and keep the top 5.
- **Metadata filters:** for example, only search documents the *current user is allowed to read*.

> **Security:** RAG pipelines are a top source of data leaks. If retrieval ignores access control, any user can ask the bot for any document. Retrieved text is also untrusted input, which makes it a channel for **indirect prompt injection**.
`,
      blocks: [
        {
          type: "code",
          id: "rag-topk",
          title: "Top-k retrieval with access control",
          prompt:
            "Implement `retrieve(queryVec, chunks, k, userRole)`. Each chunk is `{ id, vector, allowedRoles }`. Only consider chunks whose `allowedRoles` includes `userRole`. Score the rest by cosine similarity and return the ids of the top k, best first.",
          starter: `function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function retrieve(queryVec, chunks, k, userRole) {
  // TODO: filter by role, score, sort, take k, return ids
}
`,
          tests: [
            {
              name: "returns top-k by similarity",
              code: `const chunks = [
  { id: "a", vector: [1, 0], allowedRoles: ["user"] },
  { id: "b", vector: [0.9, 0.1], allowedRoles: ["user"] },
  { id: "c", vector: [0, 1], allowedRoles: ["user"] },
];
assertEqual(retrieve([1, 0], chunks, 2, "user"), ["a", "b"])`,
            },
            {
              name: "respects access control",
              code: `const chunks = [
  { id: "salaries", vector: [1, 0], allowedRoles: ["hr"] },
  { id: "handbook", vector: [0.7, 0.3], allowedRoles: ["user", "hr"] },
];
assertEqual(retrieve([1, 0], chunks, 1, "user"), ["handbook"])`,
            },
            { name: "k larger than available", code: "assertEqual(retrieve([1,0], [{id:'x',vector:[1,1],allowedRoles:['user']}], 5, 'user'), ['x'])" },
          ],
          hints: [
            "chunks.filter(c => c.allowedRoles.includes(userRole))",
            ".map(c => ({ id: c.id, score: cosine(queryVec, c.vector) })).sort((a, b) => b.score - a.score)",
          ],
          solution: `function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function retrieve(queryVec, chunks, k, userRole) {
  return chunks
    .filter((c) => c.allowedRoles.includes(userRole))
    .map((c) => ({ id: c.id, score: cosine(queryVec, c.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((c) => c.id);
}
`,
        },
      ],
    },
    {
      slug: "agents-and-tools",
      title: "Agents & Tool Calling",
      summary: "An agent is an LLM in a loop with tools. Learn the loop, the failure modes and the guardrails.",
      duration: "14:20",
      notes: `
An **agent** is a model that can take actions: call an API, run code, search, send email. It does this in a loop until the task is done.

\`\`\`
while not done:
    response = llm(messages, tools)
    if response.tool_calls:
        results = execute(response.tool_calls)   # your code runs here
        messages += [response, results]
    else:
        done = True
\`\`\`

The model never executes anything itself. It **emits a structured request** (tool name + JSON arguments), *your* code runs it, and the result goes back into the context.

## Designing good tools

- Clear names and descriptions. The model reads them like documentation.
- Narrow, well-typed parameters (enums beat free text).
- Return concise, relevant results instead of 10,000-line dumps.
- Report errors in a way the model can recover from.

## Where agents go wrong

| Failure | Mitigation |
| --- | --- |
| Loops forever | Step limits, budgets |
| Hallucinated arguments | Schema validation before execution |
| Destructive actions | Human approval for irreversible operations |
| **Injected instructions in tool results** | Least privilege, treat tool output as untrusted, confirm sensitive actions |

> The **"lethal trifecta"**: an agent with (1) access to private data, (2) exposure to untrusted content and (3) a way to communicate externally can be tricked into exfiltrating that data. Break at least one leg.
`,
      blocks: [
        {
          type: "quiz",
          id: "rag-agent-quiz",
          questions: [
            {
              q: "When an LLM 'calls a tool', who actually executes it?",
              options: [
                "The model runs it on its own servers",
                "Your application code, which receives the tool name and arguments from the model",
                "The user's browser automatically",
                "Nobody, it's simulated",
              ],
              answer: 1,
              explain: "The model only outputs a structured request. Your code decides whether and how to run it, and that decision point is where you enforce validation and permissions.",
            },
            {
              q: "An email-reading agent can also send emails and browse the web. Which risk does this create?",
              options: [
                "Higher latency only",
                "A malicious email could instruct it to forward private data to an attacker",
                "Token costs increase linearly",
                "None if the system prompt says 'be safe'",
              ],
              answer: 1,
              explain: "Private data + untrusted content + external communication = the lethal trifecta. Remove a leg (for example, require approval for outbound email).",
            },
            {
              q: "What's the best way to handle irreversible tool actions (delete repo, transfer money)?",
              options: [
                "Trust the model's judgment",
                "Require explicit human confirmation and scope permissions narrowly",
                "Lower the temperature",
                "Add 'be careful' to the prompt",
              ],
              answer: 1,
              explain: "Human-in-the-loop approval and least-privilege credentials are the reliable controls. Prompts are not.",
            },
          ],
        },
      ],
    },
  ],
};
