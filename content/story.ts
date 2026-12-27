// Copy for the home-page story. Edit freely: components only read from here.

/** The short version, told in four steps on the home page. */
export const story = [
  { id: 'origins', when: '2023', title: 'It started with a flood warning', photo: 'isef-poster', crop: 'object-top', alt: 'Tinevimbo at Regeneron ISEF 2023 with the flood forecasting poster and finalist certificate',
    text: 'Before LLM tools, and before any formal computer science, I built an AI gadget to warn rural communities that a flood was coming. It took me to Regeneron ISEF as a finalist for Zimbabwe.' },
  { id: 'keeper', when: '2025', title: 'Then a startup, Latentia', photo: 'talk-cloud-symposium', crop: 'object-[50%_30%]', alt: 'Tinevimbo speaking at a cloud computing symposium',
    text: 'We built Keeper, an AI financial analyst whose numbers are calculated and traced to their source, not guessed. We didn’t raise the funding to scale it, but Keeper is still live, and it taught me what makes people trust an AI.', href: 'keeper', link: 'Try Keeper' },
  { id: 'research', when: '2026', title: 'Into research, at TPU scale', photo: 'poster-session', crop: 'object-[50%_88%]', alt: 'A student research poster session in a glass pavilion',
    text: 'I moved deeper into how models think: teaching one when to reason and when to just answer, steering models in batches, and running reinforcement learning on a 64-chip TPU cluster.', href: 'kwtfsBlog', link: 'Read the latest write-up' },
  { id: 'victories', when: 'Dec 2026', title: 'Third place at Econet E-Novate', photo: 'econet-prize', crop: 'object-[50%_30%]', alt: 'The Swimming Elephants team with the third-prize cheque at Econet E-Novate 2026',
    text: 'Three rounds, three agents, with team Swimming Elephants. We finished with MusikaAI, a voice store where AI agents negotiate for you, and won US$3,000 in the University Category.' },
] as const;

export const roadmap = [
  { stop: 'Now', title: 'Weight-space programming', note: 'Agents that read and edit network weights with interpretability tools. Results, then a paper.' },
  { stop: '2027', title: 'Research residency', note: 'Working inside a frontier lab on reasoning, interpretability and efficient inference.', placeholder: true },
  { stop: '2027', title: 'Adaptive compute at scale', note: 'Taking kwtfs from Qwen3-4B to larger models and real serving stacks.' },
  { stop: 'Later', title: 'Build again', note: 'Keeper taught me what customers trust. The next company starts from there.', placeholder: true },
  { stop: 'Always', title: 'Bring it home', note: 'Tools that work on slow connections and shared devices, for people with fewer resources.' },
];

export const latentia = {
  heading: 'Latentia & Keeper',
  kicker: 'The startup',
  paragraphs: [
    'Latentia set out to amplify scientific genius, and its first product was Keeper: an AI financial analyst for people who cannot afford one.',
    'The hard problems were not in the model. They were in getting people to trust the answers. So Keeper’s maths runs in a sandbox, every number links back to the document it came from, and a test suite catches accuracy regressions before release. Keeper orchestrates, Clerk books, Analyst verifies.',
    'We didn’t raise the funding to scale it. Keeper is still live, still answering, and everything it taught me about trust, agents and shipping is now in my work.',
  ],
};

export const econet = {
  heading: 'Three stages, three agents',
  stages: [
    { n: 'Stage I', title: 'Hallucination Hunt', note: 'Every claim marked TRUE or FALSE, with the clause that proves it. 100% on the practice set.', repo: 'https://github.com/TinevimboMusingadi/eco-hacks-stage1' },
    { n: 'Semifinal', title: 'Untouched', note: 'An unattended Fix-It agent: reproduce, patch, verify against the tests, then stop and report.', repo: 'https://github.com/TinevimboMusingadi/special-meme' },
    { n: 'Final', title: 'MusikaAI', note: 'A voice-powered store where AI agents negotiate on behalf of humans and settle with escrow. 3rd place, then on stage to talk about it.', repo: 'https://github.com/TinevimboMusingadi/potential-bassoon' },
  ],
};

export const victories = [
  { title: 'Econet E-Novate 2026', result: '3rd place · US$3,000', where: 'Harare · University Category', photo: 'econet-prize' },
  { title: 'POTRAZ AI4I Challenge 2026', result: 'Champion', where: 'Nyanga · 31 July 2026', photo: 'ai4i-trophy' },
  { title: 'Cassava AI Hackathon', result: '3rd prize', where: 'Deep Learning Indaba 2026 · Lagos', photo: 'cassava-prize' },
  { title: 'Regeneron ISEF 2023', result: 'Finalist for Zimbabwe', where: 'International Science & Engineering Fair', photo: 'isef-poster' },
];
