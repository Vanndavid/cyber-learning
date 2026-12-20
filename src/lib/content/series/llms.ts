import type { Series } from "../types";

export const llms: Series = {
  slug: "how-llms-work",
  title: "How LLMs Actually Work",
  tagline: "Tokens, embeddings, attention and sampling, demystified.",
  description:
    "Large language models aren't magic, and they aren't databases. They predict the next token. This series goes through the pipeline piece by piece: how text becomes tokens, how tokens become vectors, how attention mixes context, and how the next word gets picked. Every concept comes with something you can poke at.",
  topic: "ai",
  difficulty: "Intermediate",
  skills: ["Tokenization (BPE)", "Embeddings", "Self-attention", "Sampling strategies"],
  episodes: [
    {
      slug: "tokens-not-words",
      title: "Tokens, Not Words",
      summary: "LLMs never see letters or words. They see tokens. Build a byte-pair-encoding tokenizer and see why that matters.",
      duration: "12:18",
      notes: `
Before a model reads anything, a **tokenizer** chops text into chunks from a fixed vocabulary (typically 50k–200k entries). Common words become one token, and rare words get split into pieces.

## Byte-Pair Encoding (BPE)

Most LLM tokenizers are trained with BPE:

1. Start with every character (or byte) as its own token.
2. Count every adjacent pair of tokens in a big corpus.
3. **Merge** the most frequent pair into a new token.
4. Repeat until the vocabulary reaches the target size.

The merges are saved in order, and to tokenize new text you replay them.

## Why you should care

- **Pricing & context limits** are measured in tokens, not words. English averages about 0.75 words per token, and many other languages get split into far more tokens for the same meaning.
- **Spelling and counting are hard** for LLMs because the model never sees the individual letters inside a token like \`strawberry\`.
- **Security:** token boundaries affect filters. A blocklist that looks for one token can be dodged by text that tokenizes differently, such as odd spacing, homoglyphs or mixed case.

Train your own BPE tokenizer in the lab below.
`,
      blocks: [
        { type: "lab", id: "tokenizer" },
        {
          type: "quiz",
          id: "llm-token-quiz",
          questions: [
            {
              q: "Why does an LLM often miscount the letter 'r' in \"strawberry\"?",
              options: [
                "It wasn't trained on fruit",
                "It sees a few multi-character tokens, not individual letters",
                "The temperature was too high",
                "Counting requires a GPU",
              ],
              answer: 1,
              explain: "The model only sees token IDs. The letters inside a token are never directly visible to it.",
            },
            {
              q: "In BPE training, which pair gets merged next?",
              options: [
                "The alphabetically first pair",
                "The most frequent adjacent pair in the corpus",
                "The longest pair",
                "A random pair",
              ],
              answer: 1,
              explain: "BPE greedily merges whichever adjacent pair occurs most often, so frequent substrings become single tokens.",
            },
          ],
        },
      ],
    },
    {
      slug: "embeddings",
      title: "Embeddings: Meaning as Geometry",
      summary: "Every token becomes a vector. Similar meanings point in similar directions, and cosine similarity measures it.",
      duration: "10:51",
      notes: `
Each token ID is looked up in an **embedding table**, which turns it into a vector of hundreds or thousands of numbers. During training these vectors arrange themselves so that **related concepts end up near each other**.

## Cosine similarity

To compare two embeddings we usually ignore their length and look only at the angle between them:

\`\`\`
cos(a, b) = (a · b) / (‖a‖ × ‖b‖)
\`\`\`

- **1** → same direction (very similar)
- **0** → orthogonal (unrelated)
- **−1** → opposite

## Where you'll use this

- **Semantic search & RAG:** embed the user's question, then find the document chunks with the highest cosine similarity.
- **Deduplication & clustering**
- **Anomaly detection in security logs:** embed log lines and flag the outliers.

> The famous example \`king − man + woman ≈ queen\` works because directions in embedding space can encode concepts like gender or tense.
`,
      blocks: [
        {
          type: "code",
          id: "llm-cosine",
          title: "Cosine similarity",
          prompt:
            "Implement `norm(v)` (Euclidean length) and `cosine(a, b)`. Then implement `mostSimilar(query, items)`, where items is an array of `{ label, vector }`. It should return the label of the item most similar to `query`.",
          starter: `function norm(v) {
  // sqrt of the sum of squares
}

function cosine(a, b) {
  // dot(a, b) / (norm(a) * norm(b))
}

function mostSimilar(query, items) {
  // return the label with the highest cosine similarity
}
`,
          tests: [
            { name: "norm([3,4]) = 5", code: "assertClose(norm([3,4]), 5)" },
            { name: "identical vectors → 1", code: "assertClose(cosine([1,2,3],[1,2,3]), 1)" },
            { name: "length doesn't matter", code: "assertClose(cosine([1,1],[10,10]), 1)" },
            { name: "orthogonal → 0", code: "assertClose(cosine([1,0],[0,1]), 0)" },
            { name: "opposite → -1", code: "assertClose(cosine([1,2],[-1,-2]), -1)" },
            {
              name: "mostSimilar finds the neighbour",
              code: `const items = [
  { label: "cat",    vector: [0.9, 0.8, 0.1] },
  { label: "car",    vector: [0.1, 0.2, 0.95] },
  { label: "kitten", vector: [0.85, 0.9, 0.05] },
];
assertEqual(mostSimilar([0.8, 0.95, 0.0], items), "kitten")`,
            },
          ],
          hints: ["Math.hypot(...v) is a shortcut for norm.", "Track the best score while looping over items."],
          solution: `function norm(v) {
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0));
}

function cosine(a, b) {
  const dot = a.reduce((s, x, i) => s + x * b[i], 0);
  return dot / (norm(a) * norm(b));
}

function mostSimilar(query, items) {
  let best = null;
  let bestScore = -Infinity;
  for (const item of items) {
    const score = cosine(query, item.vector);
    if (score > bestScore) {
      bestScore = score;
      best = item.label;
    }
  }
  return best;
}
`,
        },
      ],
    },
    {
      slug: "attention",
      title: "Attention in Plain English",
      summary: "The mechanism that lets each token look at every other token and decide what matters.",
      duration: "15:33",
      notes: `
In the sentence *"The animal didn't cross the street because **it** was too tired"*, what does **it** refer to? To answer, the model has to look back at earlier tokens and pull in the relevant information. That is **self-attention**.

## Queries, keys and values

Each token's embedding is projected into three vectors:

- **Query (Q):** "what am I looking for?"
- **Key (K):** "what do I contain?"
- **Value (V):** "what information do I pass along if selected?"

For each token, the model scores every earlier token by the dot product \`Q · K\`, scales the scores, softmaxes them into weights, and takes a weighted sum of the **values**:

\`\`\`
Attention(Q, K, V) = softmax(Q·Kᵀ / √d) · V
\`\`\`

You already know every piece of that formula: **dot products** and **softmax**.

## Multi-head & stacking

- **Multi-head attention** runs many attention operations in parallel. One head might track grammar while another tracks coreference.
- A **transformer** stacks dozens of attention + feed-forward layers, so each layer refines the representation.
- **Causal masking** means tokens can only attend to the past. That's what makes next-token prediction possible.

## Why this matters for security

Attention doesn't distinguish "instructions from the developer" from "text from an untrusted web page". Once it's in the context window, it's all just tokens attending to tokens. That is the root cause of **prompt injection**, covered in *AI Red Teaming*.
`,
      blocks: [
        {
          type: "quiz",
          id: "llm-attention-quiz",
          questions: [
            {
              q: "In attention, what determines how much token A attends to token B?",
              options: [
                "Their distance in the sentence",
                "The dot product of A's query with B's key (after softmax)",
                "Alphabetical order",
                "The token's frequency in training data",
              ],
              answer: 1,
              explain: "Scores come from Q·K. Softmax turns them into weights that sum to 1.",
            },
            {
              q: "Why do we divide by √d in scaled dot-product attention?",
              options: [
                "To make it faster",
                "To keep dot products from growing so large that softmax saturates",
                "To normalize the values",
                "It's required for causal masking",
              ],
              answer: 1,
              explain: "With high dimensions, dot products get large and softmax becomes nearly one-hot, which leaves tiny gradients. Scaling keeps the scores in a well-behaved range.",
            },
            {
              q: "Why is prompt injection fundamentally hard to fix at the model level?",
              options: [
                "Models are too small",
                "All text in the context window is processed by the same attention mechanism, with no hard boundary between instructions and data",
                "Tokenizers are buggy",
                "It only affects open-source models",
              ],
              answer: 1,
              explain: "There is no separate 'code' and 'data' channel. Everything is tokens, which is why defenses are layered around the model.",
            },
          ],
        },
      ],
    },
    {
      slug: "sampling",
      title: "Sampling: Temperature, Top-k, Top-p",
      summary: "The model outputs probabilities, and your sampling settings decide what gets said. Tune them live.",
      duration: "9:46",
      notes: `
An LLM's final layer produces a **logit** for every token in its vocabulary. Softmax turns these into probabilities. Then we **sample**, and that step is configurable.

## The knobs

- **Temperature (T):** divide the logits by T before softmax.
  - T → 0: always pick the top token (greedy, deterministic)
  - T = 1: the model's raw distribution
  - T > 1: flatter, more random, more "creative" (and more errors)
- **Top-k:** keep only the k most likely tokens, then renormalize.
- **Top-p (nucleus):** keep the smallest set of tokens whose probabilities add up to at least p.

## Rules of thumb

| Use case | Settings |
| --- | --- |
| Extraction, classification, code | T ≈ 0 to 0.2 |
| General assistant | T ≈ 0.7, top-p ≈ 0.9 |
| Brainstorming, fiction | T ≈ 1.0 or higher |

> Hallucination is not caused only by temperature, since the model can be confidently wrong at T=0. But high temperature reliably makes unlikely, wrong tokens more frequent.
`,
      blocks: [
        { type: "lab", id: "sampling" },
        {
          type: "code",
          id: "llm-temperature",
          title: "Softmax with temperature",
          prompt:
            "Implement `softmaxT(logits, T)`: divide every logit by T, then apply a numerically stable softmax. Then implement `greedy(logits)`, which returns the index of the largest logit.",
          starter: `function softmaxT(logits, T) {
  // TODO
}

function greedy(logits) {
  // TODO: index of the max logit
}
`,
          tests: [
            { name: "T=1 is plain softmax", code: "assertClose(softmaxT([1,2,3], 1)[2], 0.6652409557748219, 1e-9)" },
            { name: "low T sharpens", code: "assert(softmaxT([1,2,3], 0.1)[2] > 0.9999, 'T=0.1 should be nearly one-hot')" },
            { name: "high T flattens", code: "const p = softmaxT([1,2,3], 100); assert(Math.abs(p[0] - p[2]) < 0.01, 'T=100 should be nearly uniform')" },
            { name: "greedy picks argmax", code: "assertEqual(greedy([0.1, 4.2, -1, 3.9]), 1)" },
          ],
          hints: ["const scaled = logits.map(z => z / T)", "Reuse your stable softmax from the Neural Networks series."],
          solution: `function softmaxT(logits, T) {
  const scaled = logits.map((z) => z / T);
  const m = Math.max(...scaled);
  const exps = scaled.map((z) => Math.exp(z - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

function greedy(logits) {
  return logits.indexOf(Math.max(...logits));
}
`,
        },
      ],
    },
  ],
};
