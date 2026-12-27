export const gallery: { name: string; alt: string; caption: string; span?: 'tall' | 'wide' }[] = [
  { name: 'econet-portrait', alt: 'Tinevimbo at the Econet AI hackathon, arms crossed', caption: 'Econet E-Novate, December 2026', span: 'tall' },
  { name: 'indaba-friends', alt: 'Selfie with friends at Deep Learning Indaba 2026', caption: 'Deep Learning Indaba · Lagos', span: 'wide' },
  { name: 'cassava-prize', alt: 'Holding the Cassava AI Hackathon third-prize cheque with a teammate', caption: 'Cassava AI Hackathon · 3rd prize', span: 'tall' },
  { name: 'braai', alt: 'Tinevimbo giving a thumbs up at a braai', caption: 'braai days, important research', span: 'tall' },
  { name: 'ai4i-stage', alt: 'On stage at the POTRAZ AI4I Challenge', caption: 'POTRAZ AI4I Challenge' },
  { name: 'mt-ziwa', alt: 'View from a mountain-top marker pointing to Mt Ziwa and Harare', caption: 'Nyanga: Mt Ziwa 13 km, Harare 187 km', span: 'tall' },
  { name: 'indaba-trio', alt: 'Three friends at Deep Learning Indaba', caption: 'new friends, same obsession', span: 'tall' },
  { name: 'poster-session', alt: 'A student research poster session in a glass pavilion', caption: 'poster day' , span: 'tall'},
  { name: 'talk-night', alt: 'Giving a talk outdoors at night in front of a projector', caption: 'talks after dark' },
  { name: 'indaba-sponsors', alt: 'Tinevimbo in front of the Deep Learning Indaba sponsor wall', caption: 'Indaba 2026', span: 'tall' },
  { name: 'isef-friends', alt: 'With a friend at ISEF', caption: 'ISEF friendships' },
  { name: 'tpu-sprint-badge', alt: 'A Google TPU Sprint badge from Deep Learning Indaba', caption: 'TPU Sprint badge', span: 'tall' },
  { name: 'hackathon-room', alt: 'A room full of hackers at laptops', caption: 'hackathon energy', span: 'wide' },
  { name: 'indaba-selfie', alt: 'Selfie at Deep Learning Indaba', caption: 'Lagos' },
  { name: 'sky-selfie', alt: 'Selfie against a blue sky', caption: 'blue sky thinking', span: 'tall' },
  { name: 'nyanga', alt: 'Sunny lawn with a view over the hills', caption: 'where I recharge', span: 'wide' },
  { name: 'talk-laptop', alt: 'Speaking into a microphone behind a laptop covered in stickers', caption: 'the sticker laptop' },
  { name: 'poster-screen', alt: 'A research poster with a laptop demo', caption: 'demo on the poster table', span: 'tall' },
  { name: 'talk-ai-week', alt: 'Speaking at AI & Innovation Week', caption: 'AI & Innovation Week' },
  { name: 'indaba-crew', alt: 'Group selfie with the Indaba crew', caption: 'the crew', span: 'wide' },
];

export const now = {
  updated: '2026-12-16',
  doing: [
    { title: 'Weight-space programming with interpretability tools', note: 'Running the pre-registered experiment matrix: loop-fix, sycophancy and backdoor audits.', href: 'https://github.com/TinevimboMusingadi/Interp-tools-wsp' },
    { title: 'kwtfs, the public release', note: 'Cleaning up code and data so anyone can reproduce adaptive-compute routing on TPUs.', href: 'https://github.com/TinevimboMusingadi/kwtfs-public' },
    { title: 'Dimensional Dynamics', note: 'Pushing the time-stretches-space idea through more data and harder tests.', href: '/dimentional-dynamics/' },
    { title: 'This website', note: 'A simpler home for the work, with two 3D places to look around.', href: '/explore/' },
  ],
  learning: ['Sparse autoencoders at scale', 'TorchTPU internals', 'Cosmology data pipelines'],
  listening: ['Dwarkesh Patel', 'Veritasium'],
};
