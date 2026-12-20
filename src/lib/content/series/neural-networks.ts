import type { Series } from "../types";

export const neuralNetworks: Series = {
  slug: "neural-networks-from-scratch",
  title: "Neural Networks from Scratch",
  tagline: "Build intuition for how machines learn, one neuron at a time.",
  description:
    "Before LLMs, before transformers, there is the neuron. This series builds a neural network from first principles: weighted sums, activations, loss functions and gradient descent. You'll write the math in JavaScript and then train a real network live in your browser.",
  topic: "ai",
  difficulty: "Beginner",
  skills: ["Perceptrons", "Activation functions", "Gradient descent", "Backpropagation"],
  episodes: [
    {
      slug: "what-is-a-neuron",
      title: "What Is a Neuron?",
      summary: "A neuron is a weighted sum followed by a squish. Learn the two lines of math that power all of deep learning.",
      duration: "9:12",
      notes: `
An artificial neuron takes some inputs, multiplies each by a **weight**, adds a **bias**, and passes the result through an **activation function**.

\`\`\`
z = w1·x1 + w2·x2 + … + wn·xn + b
a = activation(z)
\`\`\`

The weighted sum is a **dot product** between the input vector and the weight vector. You will see dot products everywhere in AI: attention scores, embedding similarity and every matrix multiplication in a GPU are all built from them.

## Why the activation?

Without an activation, stacking layers achieves nothing, because a linear function of a linear function is still linear. The activation adds *non-linearity*, which lets networks model curves, boundaries and eventually language.

The classic choice is the **sigmoid**, which squashes any real number into the range (0, 1):

\`\`\`
sigmoid(z) = 1 / (1 + e^(−z))
\`\`\`

> **Mental model:** each weight says how much one input matters, and the bias sets how easily the neuron fires.

## Your turn

Implement \`dot\` and \`sigmoid\` below. These two functions are the building blocks for the rest of the series.
`,
      blocks: [
        {
          type: "code",
          id: "nn-dot-sigmoid",
          title: "Implement a neuron",
          prompt:
            "Write `dot(a, b)`, which returns the dot product of two equal-length arrays, and `sigmoid(z)`. Then write `neuron(inputs, weights, bias)`, which returns sigmoid(dot + bias).",
          starter: `function dot(a, b) {
  // sum of a[i] * b[i]
}

function sigmoid(z) {
  // 1 / (1 + e^-z)
}

function neuron(inputs, weights, bias) {
  // combine them!
}
`,
          tests: [
            { name: "dot([1,2,3],[4,5,6]) = 32", code: "assertEqual(dot([1,2,3],[4,5,6]), 32)" },
            { name: "dot of empty vectors is 0", code: "assertEqual(dot([],[]), 0)" },
            { name: "sigmoid(0) = 0.5", code: "assertClose(sigmoid(0), 0.5)" },
            { name: "sigmoid saturates", code: "assert(sigmoid(20) > 0.999 && sigmoid(-20) < 0.001, 'sigmoid should approach 1 and 0')" },
            { name: "neuron combines both", code: "assertClose(neuron([1, 0.5], [2, -4], 0.5), 1/(1+Math.exp(-0.5)))" },
          ],
          hints: [
            "Use a for-loop or `a.reduce((sum, x, i) => sum + x * b[i], 0)`.",
            "`Math.exp(-z)` computes e^-z.",
          ],
          solution: `function dot(a, b) {
  return a.reduce((sum, x, i) => sum + x * b[i], 0);
}

function sigmoid(z) {
  return 1 / (1 + Math.exp(-z));
}

function neuron(inputs, weights, bias) {
  return sigmoid(dot(inputs, weights) + bias);
}
`,
        },
        {
          type: "quiz",
          id: "nn-neuron-quiz",
          questions: [
            {
              q: "What happens if you stack 10 layers of neurons with NO activation functions?",
              options: [
                "The network becomes 10× more expressive",
                "The whole network collapses to a single linear transformation",
                "Training becomes impossible because gradients are zero",
                "It behaves like a decision tree",
              ],
              answer: 1,
              explain: "Composing linear functions gives another linear function. Activations add the non-linearity that makes depth useful.",
            },
            {
              q: "What does the bias term let a neuron do?",
              options: [
                "Shift its activation threshold independent of the inputs",
                "Prevent overfitting",
                "Normalize its inputs",
                "Skip the activation function",
              ],
              answer: 0,
              explain: "The bias moves the decision boundary away from the origin, so the neuron can fire even when all inputs are zero, or stay quiet when they are not.",
            },
          ],
        },
      ],
    },
    {
      slug: "loss-and-gradient-descent",
      title: "Loss & Gradient Descent",
      summary: "How does a network know it's wrong, and which way to fix itself? Meet the loss function and its downhill walk.",
      duration: "11:40",
      notes: `
A network starts with random weights, so its predictions are random too. To improve, it needs a single number that says **how wrong it is**. That number is the **loss**.

## Common loss functions

| Task | Loss | Intuition |
| --- | --- | --- |
| Regression | Mean squared error | Penalize distance from the target, squared |
| Binary classification | Binary cross-entropy | Penalize confident wrong answers *hard* |
| Multi-class / LLMs | Cross-entropy | −log(probability of the correct class/token) |

Every LLM you have used was trained to minimize **cross-entropy on the next token**.

## Walking downhill

Picture the loss as a landscape over all possible weight values. The **gradient** points uphill, toward the direction of steepest increase. So we step the other way:

\`\`\`
w ← w − learningRate × ∂loss/∂w
\`\`\`

- **Learning rate too high:** you overshoot the valley and the loss explodes.
- **Learning rate too low:** training takes forever.

**Backpropagation** is just the chain rule from calculus, applied layer by layer from the output back to the input. It computes the gradient for every weight in a single backward pass.

> Training = forward pass → measure loss → backward pass → nudge weights → repeat (millions of times).
`,
      blocks: [
        {
          type: "code",
          id: "nn-gradient-step",
          title: "One step of gradient descent",
          prompt:
            "Minimize f(w) = (w − 3)². Its derivative is f'(w) = 2(w − 3). Implement `step(w, lr)`, which returns the updated weight, and `train(w0, lr, steps)`, which applies `step` repeatedly and returns the final w.",
          starter: `function step(w, lr) {
  const grad = 0; // TODO: derivative of (w - 3)^2
  return w; // TODO: move against the gradient
}

function train(w0, lr, steps) {
  let w = w0;
  // TODO
  return w;
}
`,
          tests: [
            { name: "step(0, 0.1) = 0.6", code: "assertClose(step(0, 0.1), 0.6)" },
            { name: "step at the minimum stays put", code: "assertClose(step(3, 0.5), 3)" },
            { name: "train converges to 3", code: "assertClose(train(-10, 0.1, 200), 3, 1e-4)" },
            { name: "lr too high diverges", code: "assert(Math.abs(train(0, 1.1, 50) - 3) > 100, 'with lr=1.1 the weight should blow up')" },
          ],
          hints: ["grad = 2 * (w - 3)", "return w - lr * grad"],
          solution: `function step(w, lr) {
  const grad = 2 * (w - 3);
  return w - lr * grad;
}

function train(w0, lr, steps) {
  let w = w0;
  for (let i = 0; i < steps; i++) w = step(w, lr);
  return w;
}
`,
        },
        {
          type: "quiz",
          id: "nn-loss-quiz",
          questions: [
            {
              q: "Your training loss suddenly shoots to NaN after a few steps. What's the most likely culprit?",
              options: ["Learning rate too low", "Learning rate too high", "Too few layers", "Too much data"],
              answer: 1,
              explain: "A huge learning rate overshoots the minimum and diverges. Lowering it (or clipping gradients) is the usual first fix.",
            },
            {
              q: "What is backpropagation, fundamentally?",
              options: [
                "A random search over weights",
                "The chain rule applied efficiently from output to input",
                "A way to add more layers during training",
                "A regularization technique",
              ],
              answer: 1,
              explain: "Backprop reuses intermediate results so it can apply the chain rule and get every gradient in one backward pass.",
            },
          ],
        },
      ],
    },
    {
      slug: "training-your-first-network",
      title: "Training Your First Network",
      summary: "Put it all together: build a network, hit train, and watch a decision boundary emerge in real time.",
      duration: "14:05",
      notes: `
Time to train something. The playground below runs a real multi-layer perceptron (forward pass, backprop, gradient descent) **entirely in your browser**.

## Things to try

1. Pick the **Linear** dataset with **0 hidden layers**. A single neuron can draw a straight line, so it solves this easily.
2. Switch to **XOR** and keep 0 hidden layers. Training stalls. No single straight line separates XOR, a fact that famously stalled AI research in 1969.
3. Add a hidden layer with **4 neurons**. The network now bends its boundary and solves XOR.
4. Try **Circle** and see how many neurons you need. Try **ReLU** vs **tanh**.
5. Crank the learning rate to the max and watch training go unstable.

> **Key insight:** hidden layers learn *new features* from the inputs. For XOR, the hidden neurons discover intermediate concepts like "x and y have the same sign", and the output neuron then combines them.

Complete the lab by reaching **95% accuracy** on both XOR and Circle.
`,
      blocks: [{ type: "lab", id: "neural-net" }],
    },
    {
      slug: "activations-and-softmax",
      title: "Activations & Softmax",
      summary: "ReLU, tanh, sigmoid and softmax: why modern networks prefer some activations, and how a model turns scores into probabilities.",
      duration: "10:27",
      notes: `
## The activation zoo

- **Sigmoid** squashes to (0, 1). Its gradients vanish at the extremes, which slows down deep networks.
- **tanh** squashes to (−1, 1) and is zero-centred, which helps optimization.
- **ReLU**, \`max(0, z)\`, is dead simple and doesn't saturate for positive values. It's the default in most deep nets.
- **GELU / SwiGLU** are smooth ReLU-like variants used inside modern transformers.

## Softmax: from scores to probabilities

The last layer of a classifier, or of an LLM choosing its next token, produces raw scores called **logits**. Softmax turns them into a probability distribution:

\`\`\`
softmax(z)_i = e^(z_i) / Σ_j e^(z_j)
\`\`\`

### The numerical stability trick

\`e^1000\` overflows to \`Infinity\`. Because softmax is unchanged when you subtract a constant from every logit, real implementations subtract the max first:

\`\`\`
softmax(z) = softmax(z − max(z))
\`\`\`

That one line is in every production ML library. Implement it yourself below.
`,
      blocks: [
        {
          type: "code",
          id: "nn-softmax",
          title: "Numerically stable softmax",
          prompt:
            "Implement `relu(z)` and `softmax(logits)`. The softmax must return an array of probabilities that sum to 1, and it must not return NaN for huge logits like [1000, 1001].",
          starter: `function relu(z) {
  // TODO
}

function softmax(logits) {
  // TODO: subtract the max for numerical stability
}
`,
          tests: [
            { name: "relu clamps negatives", code: "assertEqual([relu(-2), relu(0), relu(3)], [0, 0, 3])" },
            { name: "softmax sums to 1", code: "const p = softmax([1, 2, 3]); assertClose(p.reduce((a, b) => a + b, 0), 1)" },
            { name: "softmax values", code: "const p = softmax([1, 2, 3]); assertClose(p[2], 0.6652409557748219, 1e-9)" },
            { name: "stable for huge logits", code: "const p = softmax([1000, 1001]); assert(!p.some(Number.isNaN), 'got NaN, so subtract the max first'); assertClose(p[1], 0.7310585786300049, 1e-9)" },
            { name: "uniform logits → uniform probs", code: "assertEqual(softmax([5, 5, 5, 5]), [0.25, 0.25, 0.25, 0.25])" },
          ],
          hints: [
            "const m = Math.max(...logits)",
            "const exps = logits.map(z => Math.exp(z - m)); then divide each by the sum.",
          ],
          solution: `function relu(z) {
  return Math.max(0, z);
}

function softmax(logits) {
  const m = Math.max(...logits);
  const exps = logits.map((z) => Math.exp(z - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}
`,
        },
        {
          type: "quiz",
          id: "nn-activation-quiz",
          questions: [
            {
              q: "Why did ReLU largely replace sigmoid in hidden layers?",
              options: [
                "It outputs probabilities",
                "It doesn't saturate for positive inputs, so gradients flow better in deep nets",
                "It is smoother",
                "It prevents all overfitting",
              ],
              answer: 1,
              explain: "Sigmoid's gradient is at most 0.25 and fades to near zero at the extremes. Stacked layers multiply those small gradients together, so they vanish. ReLU's gradient is exactly 1 for positive inputs.",
            },
          ],
        },
      ],
    },
  ],
};
