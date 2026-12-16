export interface Channel {
  name: string;
  handle: string;
  url: string;
  why: string;
  shelf: 'frontier' | 'builders' | 'wonder';
  confirmed: boolean; // false = suggested addition, Tinevimbo to confirm
  spine: string; // book spine colour
}

export const shelves: Record<Channel['shelf'], { title: string; note: string }> = {
  frontier: { title: 'The Frontier', note: 'Where research is heading, in the researchers’ own words' },
  builders: { title: 'The Builders', note: 'How companies and products actually get made' },
  wonder: { title: 'The Cabinet of Wonders', note: 'Science and maths, made visual' },
};

export const channels: Channel[] = [
  { name: 'Dwarkesh Patel', handle: '@DwarkeshPatel', url: 'https://www.youtube.com/@DwarkeshPatel', why: 'Long, deep conversations with the people building AGI. The best questions on the internet.', shelf: 'frontier', confirmed: true, spine: '#7a2e1f' },
  { name: 'Y Combinator', handle: '@ycombinator', url: 'https://www.youtube.com/@ycombinator', why: 'How startups are really built, from the people who fund them.', shelf: 'builders', confirmed: true, spine: '#b5541f' },
  { name: 'a16z', handle: '@a16z', url: 'https://www.youtube.com/@a16z', why: 'Where technology, markets and the future meet.', shelf: 'builders', confirmed: true, spine: '#3b2a1a' },
  { name: 'Veritasium', handle: '@veritasium', url: 'https://www.youtube.com/@veritasium', why: 'Physics and curiosity, the reason a side quest like Dimensional Dynamics exists.', shelf: 'wonder', confirmed: true, spine: '#2f4a6d' },
  { name: 'Kurzgesagt – In a Nutshell', handle: '@kurzgesagt', url: 'https://www.youtube.com/@kurzgesagt', why: 'Big ideas, beautifully animated.', shelf: 'wonder', confirmed: true, spine: '#5b3a6e' },
  { name: '3Blue1Brown', handle: '@3blue1brown', url: 'https://www.youtube.com/@3blue1brown', why: 'The maths of neural networks, made visible.', shelf: 'wonder', confirmed: false, spine: '#1f3a5a' },
  { name: 'Andrej Karpathy', handle: '@AndrejKarpathy', url: 'https://www.youtube.com/@AndrejKarpathy', why: 'Building LLMs from scratch, one line at a time.', shelf: 'frontier', confirmed: false, spine: '#4a5a2a' },
  { name: 'Yannic Kilcher', handle: '@YannicKilcher', url: 'https://www.youtube.com/@YannicKilcher', why: 'Paper walkthroughs, the research firehose.', shelf: 'frontier', confirmed: false, spine: '#6b4a1f' },
  { name: 'Two Minute Papers', handle: '@TwoMinutePapers', url: 'https://www.youtube.com/@TwoMinutePapers', why: 'What a time to be alive.', shelf: 'frontier', confirmed: false, spine: '#8a3a2a' },
  { name: 'Acquired', handle: '@AcquiredFM', url: 'https://www.youtube.com/@AcquiredFM', why: 'The full stories behind great companies.', shelf: 'builders', confirmed: false, spine: '#2a4a3a' },
  { name: 'Lenny’s Podcast', handle: '@LennysPodcast', url: 'https://www.youtube.com/@LennysPodcast', why: 'Product sense from people who have shipped at scale.', shelf: 'builders', confirmed: false, spine: '#9a6a2a' },
];

export const readingDesk = [
  { title: 'Speculative Speculative Decoding', by: 'Kumar, Dao, May · ICLR 2026', href: 'https://arxiv.org/abs/2603.03251', note: 'Reimplemented on TPU.' },
  { title: 'Weight-space programming', by: 'Takehi et al. · 2026', href: 'https://rikiyat.github.io/blog/weight-space-programming/', note: 'The starting point for my interp-tools study.' },
  { title: 'Information Theory, Inference and Learning Algorithms', by: 'David MacKay', href: 'https://www.inference.org.uk/mackay/itila/', note: 'The book I held up on the Cassava podium.' },
];
