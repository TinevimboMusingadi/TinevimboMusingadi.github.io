export type Theme =
  | 'reasoning'
  | 'interpretability'
  | 'inference'
  | 'training'
  | 'multimodal'
  | 'agents'
  | 'security'
  | 'physics'
  | 'product';

export type Kind = 'research' | 'engineering' | 'both';

export type SketchId =
  | 'scales'
  | 'lens'
  | 'tpu'
  | 'river'
  | 'automaton'
  | 'ledger'
  | 'flood'
  | 'orbit'
  | 'eye'
  | 'gears'
  | 'quill';

export interface Project {
  slug: string;
  title: string;
  /** one line: what makes it novel */
  novelty: string;
  summary: string;
  themes: Theme[];
  kind: Kind;
  sketch: SketchId;
  when: string; // YYYY-MM
  repo?: string; // GitHub repo name (public) for live stats
  links?: { label: string; href: string }[];
  featured?: boolean;
  privateNote?: string;
  stack?: string[];
}

export const themeLabels: Record<Theme, string> = {
  reasoning: 'Reasoning models',
  interpretability: 'Interpretability',
  inference: 'Inference & decoding',
  training: 'Training & RL on TPUs',
  multimodal: 'Multimodal',
  agents: 'Agents',
  security: 'Security & systems',
  physics: 'Physics',
  product: 'Products',
};

export const projects: Project[] = [
  {
    slug: 'kwtfs',
    title: 'Knowing When to Think Fast or Slow',
    novelty: 'Teaches one model when to answer in one step, answer briefly, or reason first. It matches always-reasoning accuracy with about 30% fewer tokens.',
    summary:
      'Qwen3-4B with a LoRA adapter, trained with Tunix (JAX) on spot TPUs. Routing labels come from measuring the model in every mode, not from task names. SFT teaches the modes; GRPO with an annealed regret reward improves routing and is far more stable than an outcome-only reward across 5 seeds.',
    themes: ['reasoning', 'training'],
    kind: 'research',
    sketch: 'scales',
    when: '2026-12',
    repo: 'kwtfs-public',
    links: [
      { label: 'Write-up', href: 'https://tinevimbomusingadi.github.io/kwtfs-blog/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/kwtfs-public' },
    ],
    featured: true,
    stack: ['JAX', 'Tunix', 'TPU', 'GRPO', 'Qwen3-4B'],
  },
  {
    slug: 'weight-space-programming',
    title: 'Interp tools for weight-space programming',
    novelty: 'Asks whether interpretability tools make LLM agents better at reading and editing neural-network weights directly.',
    summary:
      'Builds on recent work showing frontier LLMs can edit weights. The agent gets an interpretability toolkit (built on interp-engine), probes, SAE features and a growing tool library. Tasks include loop fixing, sycophancy and backdoor audits, with compute-matched, pre-registered experiments and recursive-improvement rounds.',
    themes: ['interpretability', 'agents'],
    kind: 'research',
    sketch: 'lens',
    when: '2026-12',
    repo: 'Interp-tools-wsp',
    links: [
      { label: 'Write-up', href: 'https://tinevimbomusingadi.github.io/Interp-tools-wsp/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/Interp-tools-wsp' },
    ],
    featured: true,
    stack: ['interp-engine', 'SAEs', 'Claude on Vertex', 'Gemini'],
  },
  {
    slug: 'dimensional-dynamics',
    title: 'Dimensional Dynamics: does time stretch space?',
    novelty: 'A physics side quest: could the passage of time itself drive the expansion of empty space? Tested in six experiments against data.',
    summary:
      'Six interactive experiments: equal ticks and equal stretches, how matter and empty space combine, whether the effect builds up with age, noise and stability, a density-dependent clock as a dark-energy alternative, and density response.',
    themes: ['physics'],
    kind: 'research',
    sketch: 'orbit',
    when: '2026-12',
    links: [{ label: 'Explore the experiments', href: '/dimentional-dynamics/' }],
    featured: true,
  },
  {
    slug: 'steering-tpu',
    title: 'Batched LLM steering on TPU',
    novelty: 'Hundreds of steering experiments in a single forward pass: every batch row runs its own direction, layer and strength.',
    summary:
      'Built for TorchTPU Sprint 26H4 on a single TPU v5e chip with Qwen3-0.6B, covering refusal, mixing and compile modes. Written up as an eight-part blog, including a TorchTPU-vs-GPU dynamic-shape inference benchmark.',
    themes: ['interpretability', 'inference'],
    kind: 'both',
    sketch: 'gears',
    when: '2026-11',
    repo: 'llm-steering-tpu',
    links: [
      { label: 'Blog series', href: 'https://tinevimbomusingadi.github.io/steering-blog/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/llm-steering-tpu' },
    ],
    featured: true,
    stack: ['PyTorch', 'TorchTPU', 'TPU v5e'],
  },
  {
    slug: 'torchtpu-bench',
    title: 'TorchTPU dynamic-shape inference bench',
    novelty: 'Same PyTorch code, same request traces: how TorchTPU and a GPU handle LLM inference when shapes keep changing.',
    summary: 'A benchmark harness comparing dynamic-shape LLM serving on TorchTPU and GPU.',
    themes: ['inference'],
    kind: 'engineering',
    sketch: 'tpu',
    when: '2026-12',
    repo: 'torchtpu-dynamic-inference-bench',
  },
  {
    slug: 'mode-switch',
    title: 'Mode-Switch LLMs',
    novelty: 'Native multi-system reasoning: one model that switches between creative, formal and step-by-step modes mid-generation.',
    summary: 'Custom attention masking and activation gating on Qwen2.5 1.5B/3B backbones, with 31 unit tests and a budget ledger for synthesis runs.',
    themes: ['reasoning'],
    kind: 'research',
    sketch: 'scales',
    when: '2026-10',
    privateNote: 'Private research repo',
  },
  {
    slug: 'lm-world-model',
    title: 'Do small LMs build a world model?',
    novelty: 'Can a small model learn to simulate code execution by internalising the rules of computation instead of memorising outputs?',
    summary: 'Qwen2.5-0.5B learned 169 of 170 single steps, but got only 33 of 300 longer programs right in one pass. Given a loop that feeds each answer into the next step, it got all 300.',
    themes: ['interpretability', 'reasoning'],
    kind: 'research',
    sketch: 'gears',
    when: '2026-12',
    repo: 'lm-world-model',
    links: [
      { label: 'Write-up', href: 'https://tinevimbomusingadi.github.io/lm-world-model/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/lm-world-model' },
    ],
  },
  {
    slug: 'agent-memory',
    title: 'Compaction Index: memory for coding agents',
    novelty: 'Coding agents forget when their history is summarised. This keeps the summary, but stores everything it drops and makes it searchable.',
    summary: 'Keyword and embedding search over evicted events, shared across agents. In small early tests it recalled every planted fact after repeated compactions, where simulated standard methods recalled 0 to 75%. A stricter multi-agent benchmark follows.',
    themes: ['agents'],
    kind: 'research',
    sketch: 'ledger',
    when: '2026-11',
    repo: 'agent-memory-notes',
    links: [
      { label: 'Write-up', href: 'https://tinevimbomusingadi.github.io/agent-memory-notes/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/agent-memory-notes' },
    ],
  },
  {
    slug: 'compute-currency',
    title: 'Future Compute as Currency',
    novelty: 'What happens when AI agents are paid in hours of future inference instead of dollars, and pay for every token they burn?',
    summary: 'A live marketplace where LLM agents bid, deliver, grade work and rewrite their own playbooks, while plain Python controls every balance, escrow and ledger entry. The write-up lets you check the recorded ledger in your browser.',
    themes: ['agents'],
    kind: 'research',
    sketch: 'ledger',
    when: '2026-12',
    links: [
      { label: 'Write-up', href: 'https://tinevimbomusingadi.github.io/potential-bassoon/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/potential-bassoon/tree/exp/compute-market/compute-market' },
    ],
  },
  {
    slug: 'preference-geometry',
    title: 'Preference as geometry',
    novelty: 'Can frozen semantic embeddings act as rewards for subjective creative writing?',
    summary: 'A first research prototype that uses embedding-space geometry as a reward signal.',
    themes: ['reasoning', 'training'],
    kind: 'research',
    sketch: 'orbit',
    when: '2026-11',
  },
  {
    slug: 'scot',
    title: 'Structured Chain-of-Thought (S-CoT)',
    novelty: 'Reasoning traces with formal step tags and verification nodes to stop reasoning drift.',
    summary: 'Training recipes and curated reasoning datasets, with custom software for collecting token-level reasoning edits.',
    themes: ['reasoning', 'training'],
    kind: 'research',
    sketch: 'quill',
    when: '2026-07',
    repo: 'S-CoT-_Training',
  },
  {
    slug: 'j-neurons',
    title: 'J-Neurons & interp-engine',
    novelty: 'Neuron-level specialisation and circuits, plus contributions to a fast, standardised interpretability engine.',
    summary: 'Activation patching, attribution and weight analysis tooling.',
    themes: ['interpretability'],
    kind: 'research',
    sketch: 'lens',
    when: '2026-07',
    repo: 'J-nuerons',
    links: [{ label: 'interp-engine fork', href: 'https://github.com/TinevimboMusingadi/interp-engine' }],
  },
  {
    slug: 'grpo-tpu',
    title: 'GRPO on a TPU v6e-64 cluster',
    novelty: 'Multi-host reinforcement learning on a 64-chip TPU cluster, from cluster provisioning to Hugging Face checkpoints.',
    summary: 'MaxText + Cluster Toolkit + Slurm, with checkpoints converted back to Hugging Face for serving. Paired with an SFT tutorial on a single v6e-8.',
    themes: ['training'],
    kind: 'engineering',
    sketch: 'tpu',
    when: '2026-09',
    repo: 'GRPO-tpu2',
    links: [{ label: 'SFT on v6e-8', href: 'https://github.com/TinevimboMusingadi/sft-tpu' }],
    featured: true,
    stack: ['JAX', 'MaxText', 'TPU v6e-64', 'Slurm'],
  },
  {
    slug: 'ssd-tpu',
    title: 'Speculative Speculative Decoding on TPU',
    novelty: 'A JAX reimplementation of SSD/Saguaro (ICLR 2026) on TPUs for Gemma and Qwen.',
    summary: 'Tree-draft verification and KV-cache management to beat memory-bandwidth-bound decoding.',
    themes: ['inference'],
    kind: 'both',
    sketch: 'river',
    when: '2026-06',
    repo: 'ssd-tpu-',
    featured: true,
    stack: ['JAX', 'Flax', 'TPU'],
  },
  {
    slug: 'qwen-tpu',
    title: 'Qwen on TPU: speculative decoding suite',
    novelty: 'Four decoding modes (AR, n-gram, draft, EAGLE) compared side by side in a live dashboard.',
    summary: 'Python control API with SSE, a terminal UI and a Next.js dashboard comparing latency, throughput and acceptance rates on vLLM/TPU.',
    themes: ['inference'],
    kind: 'engineering',
    sketch: 'river',
    when: '2026-07',
    repo: 'Qwen-on-tpu',
  },
  {
    slug: 'gemma4-ironwood',
    title: 'Gemma 4 on Ironwood TPUs',
    novelty: 'High-throughput Gemma 4 IT serving with vLLM on Google’s newest TPUs.',
    summary: 'PagedAttention and continuous batching with unified JAX/PyTorch serving.',
    themes: ['inference'],
    kind: 'engineering',
    sketch: 'tpu',
    when: '2026-07',
    repo: 'Gemma-4-tpu-inference',
  },
  {
    slug: 'omniembed',
    title: 'OmniEmbed',
    novelty: 'Reverse-engineering universal multimodal embeddings from Qwen3-Omni.',
    summary: 'Cross-modal alignment across text, audio and vision latent spaces.',
    themes: ['multimodal', 'interpretability'],
    kind: 'research',
    sketch: 'eye',
    when: '2026-06',
    repo: 'OmniEmbed',
  },
  {
    slug: 'vlm-distillation',
    title: 'VLM Distillation',
    novelty: 'Compressing frontier visual understanding into compact edge VLMs.',
    summary: 'Distillation losses and quantisation for small vision-language models.',
    themes: ['multimodal', 'training'],
    kind: 'research',
    sketch: 'eye',
    when: '2026-06',
    repo: 'VLM-Distillation',
  },
  {
    slug: 'vlm-search',
    title: 'VLM Image Search',
    novelty: 'Zero-shot text-to-image and image-to-image search on Qwen3-VL embeddings.',
    summary: 'FAISS indexing behind a FastAPI service.',
    themes: ['multimodal'],
    kind: 'engineering',
    sketch: 'eye',
    when: '2026-05',
    repo: 'VLM-Image-search',
  },
  {
    slug: 'keeper',
    title: 'Keeper: an autonomous financial analyst',
    novelty: 'Numbers are computed, not generated: every figure is calculated in a sandbox and traced to its source document.',
    summary:
      'A small team of agents: Keeper orchestrates, Clerk ingests and books, Analyst verifies. Built at Latentia with a Next.js front end, a Python back end, a neuro-symbolic document index and an accuracy test suite. Deployed on Cloud Run.',
    themes: ['agents', 'product'],
    kind: 'engineering',
    sketch: 'ledger',
    when: '2025-12',
    links: [{ label: 'Try Keeper (live)', href: 'https://keeper-frontend-249798843070.us-east4.run.app/books' }],
    featured: true,
    stack: ['Next.js', 'FastAPI', 'Gemini', 'Cloud Run'],
  },
  {
    slug: 'musika',
    title: 'MusikaAI: the voice-powered agent store',
    novelty: 'Every store is an AI sales agent and every customer has an AI shopping agent. They negotiate live, by voice, on your behalf.',
    summary: 'Econet E-Novate Hackathon 2026 final (challenge T3), 3rd place. Settles in AI tokens with escrow and runs on the CAIMEX AI gateway. Built by two coordinated Claude sessions working in lanes.',
    themes: ['agents', 'product'],
    kind: 'engineering',
    sketch: 'automaton',
    when: '2026-12',
    repo: 'potential-bassoon',
    links: [
      { label: 'Demo video', href: 'https://tinevimbomusingadi.github.io/potential-bassoon/media/' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/potential-bassoon' },
    ],
    featured: true,
  },
  {
    slug: 'untouched',
    title: 'Untouched: the unattended Fix-It agent',
    novelty: 'Give it a bug and a codebase: it reproduces, patches, verifies against the tests and stops by itself. Nobody touches the keyboard.',
    summary: 'Econet semifinal. A plain-Python orchestrator with budgets, guards and stop rules, sub-agents, and a fresh-eyes review before it reports.',
    themes: ['agents'],
    kind: 'engineering',
    sketch: 'automaton',
    when: '2026-12',
    repo: 'special-meme',
  },
  {
    slug: 'hallucination-hunt',
    title: 'Hallucination Hunt',
    novelty: 'Paste any AI-written answer: every claim is marked TRUE or FALSE, with the clause that proves it.',
    summary: 'Econet Stage 1. Fast and agent modes, deterministic guards, 100% verdicts with correct clauses on the 84-claim practice set.',
    themes: ['agents'],
    kind: 'engineering',
    sketch: 'lens',
    when: '2026-12',
    repo: 'eco-hacks-stage1',
  },
  {
    slug: 'router-ai',
    title: 'Router-AI gateway',
    novelty: 'Routes each request to the right model by latency, token budget and complexity, at 99.9% uptime.',
    summary: 'Built at IQ360 Africa: streaming fallbacks, semantic caching, rate limiting and circuit breakers for enterprise AI workloads.',
    themes: ['inference', 'product'],
    kind: 'engineering',
    sketch: 'river',
    when: '2026-03',
    privateNote: 'Private (IQ360 Africa)',
  },
  {
    slug: 'repo-to-video',
    title: 'Repo-to-Video',
    novelty: 'An onboarding agent that turns a codebase into a narrated video, notes and flash cards for new humans.',
    summary: 'An agent harness that reads a repository and produces onboarding media.',
    themes: ['agents'],
    kind: 'engineering',
    sketch: 'quill',
    when: '2026-11',
    repo: 'repo-to-video',
  },
  {
    slug: 'izwi',
    title: 'izwi: Shona speech AI',
    novelty: 'Offline-first voice capture and blind listening tests for a low-resource African language.',
    summary: 'Built at the Quantilytix AI Lab for mobile-first speech data collection and quality benchmarking.',
    themes: ['multimodal', 'product'],
    kind: 'both',
    sketch: 'quill',
    when: '2026-08',
    links: [{ label: 'izwi_collect', href: 'https://github.com/Quantilytix/izwi_collect' }],
  },
  {
    slug: 'vishing-bench',
    title: 'AfriVish-Bench',
    novelty: 'A proposed benchmark for catching AI voice agents that phone people, move them to WhatsApp and empty their mobile-money wallets.',
    summary: 'A research proposal for Apart Research’s Global South AI Safety Hackathon, June 2026. It sets out four detection tasks, a planned audio dataset, SynthID watermark checks and safeguards against misuse, built around African services like EcoCash and M-Pesa. The repo holds early baseline code; the full dataset and evaluation are still to be built.',
    themes: ['security', 'agents'],
    kind: 'research',
    sketch: 'lens',
    when: '2026-06',
    repo: 'vishing--bench',
    links: [
      { label: 'Project page', href: 'https://apartresearch.com/sprints/projects/afrivishbench-i54o' },
      { label: 'Report (PDF)', href: 'https://pys8vc40ox3z7qxp.public.blob.vercel-storage.com/files/d8ffe7be06139aa9-b79bfbd8-fd84-46a8-a075-c67943311725-AfriVish_Bench.pdf' },
      { label: 'Code', href: 'https://github.com/TinevimboMusingadi/vishing--bench' },
    ],
  },
  {
    slug: 'flood-gadget',
    title: 'AI flood forecasting & warning gadget',
    novelty: 'A last-minute flood-warning device built on deep learning. It took a schoolboy from rural Zimbabwe to Regeneron ISEF 2023.',
    summary: 'Sensors, telemetry and predictive models for rural communities, built before modern LLM tools and without formal CS training.',
    themes: ['product'],
    kind: 'both',
    sketch: 'flood',
    when: '2023-05',
    featured: true,
  },
  {
    slug: 'crypto-from-scratch',
    title: 'Cryptography, C & concurrency from scratch',
    novelty: 'No AI allowed: ciphers, hashes, threads and memory, built by hand in C, Go and Python.',
    summary: 'Plus a peer-to-peer encrypted chat (my-bit-chat), Campus-Connect in Go and a secure banking app in Java.',
    themes: ['security'],
    kind: 'engineering',
    sketch: 'gears',
    when: '2026-09',
    repo: 'my-bit-chat',
    links: [
      { label: 'Campus-Connect', href: 'https://github.com/TinevimboMusingadi/Campus-Connect' },
      { label: 'Secure-Banking-App', href: 'https://github.com/TinevimboMusingadi/Secure-Banking-App' },
    ],
  },
  {
    slug: 'fashion-agent',
    title: 'The agent that picks my outfits',
    novelty: 'A wardrobe agent with weather, memory and a weekly rotation, because why not.',
    summary: 'Gemini function calling plus Open-Meteo, in Next.js.',
    themes: ['agents'],
    kind: 'engineering',
    sketch: 'automaton',
    when: '2026-03',
    repo: 'fashion-assitance',
  },
];

/** Repo names (lower-case) the curated list already covers, so the Workshop doesn't duplicate them. */
export const curatedRepos = new Set(projects.map((p) => p.repo?.toLowerCase()).filter(Boolean) as string[]);
