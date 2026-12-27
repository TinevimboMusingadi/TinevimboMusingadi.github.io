// "The Ledger of Days": research and engineering as two interwoven threads.
// Dates are drafted from git history, photos and the CV. Tinevimbo, correct anything marked `approx`.

export type Thread = 'research' | 'engineering' | 'stage';
export type Marker = 'win' | 'poster' | 'talk' | 'collab' | 'ship' | 'paper' | 'start';

export interface Entry {
  date: string; // YYYY-MM or YYYY-MM-DD
  thread: Thread;
  marker: Marker;
  title: string;
  note: string;
  photo?: string;
  href?: string;
  approx?: boolean;
  with?: string; // collaborators / org
}

export const markerLabel: Record<Marker, string> = {
  win: 'Prize',
  poster: 'Poster',
  talk: 'Talk',
  collab: 'Together',
  ship: 'Shipped',
  paper: 'Write-up',
  start: 'Beginning',
};

export const timeline: Entry[] = [
  {
    date: '2022-07',
    thread: 'stage',
    marker: 'win',
    title: 'Africa Science Buskers Festival 2022',
    note: 'High-school science, on stage for the first time. Certificates from the festival and a Junior Medical Academy award.',
    photo: 'buskers-2022',
  },
  {
    date: '2023-05',
    thread: 'research',
    marker: 'poster',
    title: 'Regeneron ISEF 2023: finalist for Zimbabwe',
    note: 'Presented an AI last-minute flood forecasting and warning gadget at the world’s largest pre-college science fair, with the Zimbabwean flag at the booth.',
    photo: 'isef-poster',
  },
  {
    date: '2025-09',
    thread: 'research',
    marker: 'start',
    title: 'First LLM experiments',
    note: 'Chain-of-thought dynamics and step verification in open models (solid-eureka). The research thread begins.',
    approx: true,
  },
  {
    date: '2025-12',
    thread: 'engineering',
    marker: 'ship',
    title: 'Keeper goes live at Latentia',
    note: 'An autonomous financial analyst, built as a multi-agent system with sandboxed maths.',
    with: 'Latentia',
    href: 'https://keeper-frontend-249798843070.us-east4.run.app/books',
  },
  {
    date: '2026-03',
    thread: 'engineering',
    marker: 'ship',
    title: 'Router-AI gateway at IQ360 Africa',
    note: 'Enterprise model routing with streaming fallbacks, caching and 99.9% uptime.',
    with: 'IQ360 Africa',
    approx: true,
  },
  {
    date: '2026-05',
    thread: 'stage',
    marker: 'collab',
    title: 'IndabaX Zimbabwe hackathon',
    note: 'Machine learning for Zimbabwe’s banking sector and financial inclusion.',
    photo: 'hackathon-room',
  },
  {
    date: '2026-06',
    thread: 'research',
    marker: 'ship',
    title: 'Speculative Speculative Decoding on TPU',
    note: 'Reimplemented SSD/Saguaro in JAX for Gemma and Qwen, weeks after the paper.',
    href: 'https://github.com/TinevimboMusingadi/ssd-tpu-',
  },
  {
    date: '2026-06-22',
    thread: 'research',
    marker: 'paper',
    title: 'Global South AI Safety Hackathon: AfriVish-Bench',
    note: 'Proposed a benchmark for detecting AI voice-agent scams that target mobile money in Africa.',
    with: 'Apart Research sprint, Team Latentia',
    href: 'https://apartresearch.com/sprints/projects/afrivishbench-i54o',
  },
  {
    date: '2026-07',
    thread: 'engineering',
    marker: 'ship',
    title: 'Gemma 4 on Ironwood · Qwen on TPU',
    note: 'Serving and speculative-decoding dashboards on Google’s newest TPUs.',
  },
  {
    date: '2026-07-31',
    thread: 'stage',
    marker: 'win',
    title: 'POTRAZ AI4I Challenge 2026: Champion',
    note: 'For outstanding innovation and excellence in AI. Nyanga, Zimbabwe.',
    photo: 'ai4i-trophy',
  },
  {
    date: '2026-08-07',
    thread: 'stage',
    marker: 'win',
    title: 'Deep Learning Indaba 2026 · Cassava AI Hackathon, 3rd prize',
    note: 'Lagos, Nigeria. A week with Africa’s ML community, a TPU Sprint badge and a hackathon podium.',
    photo: 'cassava-prize',
    with: 'Teammate at Indaba',
  },
  {
    date: '2026-09',
    thread: 'engineering',
    marker: 'ship',
    title: 'GRPO on a TPU v6e-64 cluster',
    note: 'Multi-host RL with MaxText and Cluster Toolkit, published as a tutorial.',
    href: 'https://github.com/TinevimboMusingadi/GRPO-tpu2',
  },
  {
    date: '2026-09',
    thread: 'research',
    marker: 'collab',
    title: 'Reasoning data collection',
    note: 'Built custom software to collect token-level reasoning edits for training.',
    with: 'Research collaborators',
  },
  {
    date: '2026-10',
    thread: 'research',
    marker: 'ship',
    title: 'Mode-Switch LLMs',
    note: 'One model, several reasoning systems, switching mid-generation.',
  },
  {
    date: '2026-10',
    thread: 'stage',
    marker: 'talk',
    title: 'Talks, workshops and teaching',
    note: 'Cloud computing symposium, AI & Innovation Week, AfricaSkillsWeek 2026, and classroom sessions on building with AI.',
    photo: 'talk-cloud-symposium',
    approx: true,
  },
  {
    date: '2026-11',
    thread: 'research',
    marker: 'paper',
    title: 'TorchTPU Sprint 26H4: batched steering',
    note: 'Hundreds of steering experiments per forward pass, written up as an eight-part blog.',
    href: 'https://tinevimbomusingadi.github.io/steering-blog/',
  },
  {
    date: '2026-12-02',
    thread: 'research',
    marker: 'paper',
    title: 'Knowing When to Think Fast or Slow',
    note: 'Research post: a model that routes its own compute. Same accuracy as always reasoning, about 30% fewer tokens.',
    href: 'https://tinevimbomusingadi.github.io/kwtfs-blog/',
  },
  {
    date: '2026-12-06',
    thread: 'stage',
    marker: 'collab',
    title: 'Econet E-Novate · Stage 1: Hallucination Hunt',
    note: 'A claim checker that marks every sentence TRUE or FALSE with the clause that proves it.',
    with: 'Swimming Elephants',
  },
  {
    date: '2026-12-07',
    thread: 'stage',
    marker: 'collab',
    title: 'Econet E-Novate · Semifinal: Untouched',
    note: 'An unattended Fix-It agent: bug in, verified patch out, nobody touches the keyboard.',
    with: 'Swimming Elephants',
  },
  {
    date: '2026-12-09',
    thread: 'stage',
    marker: 'win',
    title: 'Econet E-Novate 2026 final: 3rd place, US$3,000',
    note: 'MusikaAI: a voice-powered store where AI agents negotiate on behalf of humans. University Category, then on stage to talk about it.',
    photo: 'econet-prize',
    with: 'Swimming Elephants',
  },
  {
    date: '2026-12-14',
    thread: 'research',
    marker: 'start',
    title: 'Weight-space programming · Dimensional Dynamics',
    note: 'Agents with interpretability tools editing weights directly, and a physics side quest: does time stretch space?',
  },
];
