import Link from 'next/link';
import Hero from '@/components/hero/Hero';
import Folio from '@/components/ink/Folio';
import InkSketch from '@/components/ink/InkSketch';
import MarginNote from '@/components/ink/MarginNote';
import Plate from '@/components/ink/Plate';
import Reveal from '@/components/motion/Reveal';
import ProjectCard from '@/components/story/ProjectCard';
import LedgerOfDays from '@/components/story/LedgerOfDays';
import Itinerary from '@/components/story/Itinerary';
import TwoHands from '@/components/story/TwoHands';
import { projects } from '@/content/projects';
import { latentia, econet, victories } from '@/content/story';
import { site } from '@/content/site';

const bySlug = (s: string) => projects.find((p) => p.slug === s)!;
const researchFeature = ['kwtfs', 'weight-space-programming', 'steering-tpu', 'dimensional-dynamics', 'lm-world-model', 'mode-switch'].map(bySlug);
const engineFeature = ['grpo-tpu', 'ssd-tpu', 'gemma4-ironwood', 'router-ai', 'torchtpu-bench', 'qwen-tpu'].map(bySlug);

const stats = [
  { n: '64', unit: 'TPU chips', note: 'one multi-host RL run (v6e-64)' },
  { n: '~30%', unit: 'fewer tokens', note: 'same accuracy as always reasoning (kwtfs)' },
  { n: '100s', unit: 'experiments / pass', note: 'batched steering on one TPU chip' },
  { n: '99.9%', unit: 'uptime', note: 'Router-AI enterprise gateway' },
];

export default function Home() {
  return (
    <>
      <Hero />

      {/* II · ORIGINS */}
      <Folio id="origins" roman="II" kicker="Origins" title={<>It began with a river that floods, and a boy who wanted to <em className="text-chalk">warn</em> people first.</>}>
        <div className="grid items-start gap-12 md:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <p className="drop-cap text-xl leading-relaxed">
              Before LLM tools, and before any formal computer-science class, I built an AI flood forecasting and warning gadget
              for rural communities: sensors, telemetry and a deep-learning model to give people the last minutes they need. It took me to the
              Regeneron International Science and Engineering Fair in 2023 as a finalist for Zimbabwe.
            </p>
            <p className="mt-6 text-lg text-ink-soft">
              That project set the pattern I still follow: find a problem that matters, learn whatever it takes, build the thing, then
              stand next to a poster and explain it to strangers. Science festivals in high school, ISEF, and later Deep Learning Indaba
              in Lagos: the stage keeps changing, the habit doesn’t.
            </p>
            <div className="mt-8">
              <MarginNote rotate={-2} className="text-2xl">no tutorials, just stubbornness and a soldering iron</MarginNote>
            </div>
          </Reveal>
          <div className="relative">
            <InkSketch id="flood" scrub className="absolute -top-16 right-0 h-40 w-56 opacity-80" label="Sketch of the flood warning tower" />
            <div className="grid grid-cols-5 gap-4 pt-24">
              <Plate name="isef-poster" alt="Tinevimbo at Regeneron ISEF 2023 with the flood forecasting poster and finalist certificate" caption="ISEF 2023 · finalist" className="col-span-3 aspect-[4/5]" tilt={-1.5} />
              <div className="col-span-2 space-y-4 pt-10">
                <Plate name="isef-flag" alt="Team Zimbabwe at ISEF with the national flag" className="aspect-[4/3]" tilt={2} />
                <Plate name="buskers-2022" alt="Certificates from the Africa Science Buskers Festival 2022" caption="Science Buskers, 2022" className="aspect-[4/3]" tilt={-1} />
              </div>
            </div>
          </div>
        </div>
      </Folio>

      {/* III · THE TWO HANDS */}
      <Folio id="two-hands" roman="III" kicker="The two hands" title={<>Leonardo kept one notebook for art and engineering. <span className="italic text-ink-soft">So do I.</span></>}>
        <TwoHands />
      </Folio>

      {/* IV · RESEARCH */}
      <Folio id="research" roman="IV" kicker="Research" title={<>Questions about how models <em className="text-chalk">think</em>, and how to look inside them.</>}>
        <Reveal className="mb-12 max-w-3xl text-lg text-ink-soft">
          When should a model reason, and when should it just answer? Do small models build world models? Can an agent with
          interpretability tools edit weights directly? And sometimes the question is about the universe itself.
        </Reveal>
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {researchFeature.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={(i % 3) * 0.08}>
              <ProjectCard p={p} index={i} />
            </Reveal>
          ))}
        </ul>
        <Reveal className="mt-10">
          <Link href="/research/" className="ink-link text-lg">Open the full research codex →</Link>
        </Reveal>
      </Folio>

      {/* V · ENGINES */}
      <Folio id="engines" roman="V" kicker="Engines" title={<>Then I build the machines that make the ideas <em className="text-chalk">fast</em>.</>}>
        <dl className="mb-14 grid grid-cols-2 gap-px overflow-hidden border border-ink/15 bg-ink/15 md:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.unit} delay={i * 0.08} className="bg-paper p-6">
              <dt className="font-display text-5xl font-light text-chalk md:text-6xl">{s.n}</dt>
              <dd className="mt-1">
                <span className="smallcaps text-sm">{s.unit}</span>
                <span className="mt-1 block text-sm text-ink-soft">{s.note}</span>
              </dd>
            </Reveal>
          ))}
        </dl>
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {engineFeature.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={(i % 3) * 0.08}>
              <ProjectCard p={p} index={i + researchFeature.length} />
            </Reveal>
          ))}
        </ul>
      </Folio>

      {/* VI · LATENTIA & KEEPER */}
      <Folio id="latentia" roman="VI" kicker={latentia.kicker} title={<>Latentia &amp; Keeper: <span className="italic">numbers that are computed, not generated.</span></>}>
        <div className="grid items-center gap-14 md:grid-cols-[1fr_1.1fr]">
          <Reveal className="leaf relative p-8">
            <InkSketch id="ledger" className="h-56 w-full" label="Sketch of Keeper's ledger with a gear" />
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[
                ['Keeper', 'orchestrates'],
                ['Clerk', 'ingests & books'],
                ['Analyst', 'verifies'],
              ].map(([a, b]) => (
                <div key={a} className="border border-ink/15 px-2 py-3">
                  <p className="font-display text-xl font-semibold">{a}</p>
                  <p className="text-xs text-ink-soft">{b}</p>
                </div>
              ))}
            </div>
            <MarginNote className="absolute -right-4 -top-6 text-xl" rotate={6}>still live ↗</MarginNote>
          </Reveal>
          <div>
            {latentia.paragraphs.map((t, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <p className={`mb-5 text-lg leading-relaxed ${i === 2 ? 'border-l-2 border-chalk pl-5 italic text-ink' : 'text-ink-soft'}`}>{t}</p>
              </Reveal>
            ))}
            <Reveal className="mt-8 flex flex-wrap gap-4">
              <a href={site.links.keeper} className="inline-flex items-center gap-3 border border-ink bg-ink px-6 py-3 text-paper transition-colors hover:border-chalk hover:bg-chalk">
                Try Keeper, live →
              </a>
            </Reveal>
          </div>
        </div>
      </Folio>

      {/* VII · VICTORIES */}
      <Folio id="victories" roman="VII" kicker="Victories" title={<>Econet E-Novate 2026: <em className="text-chalk">three stages, three agents</em>, third place.</>}>
        <div className="grid gap-12 md:grid-cols-[1.2fr_1fr]">
          <Reveal>
            <Plate name="econet-prize" alt="Tinevimbo receiving the US$3,000 cheque for team Swimming Elephants at the Econet E-Novate Expo 2026" caption="Team Swimming Elephants · University Category · 9 Dec 2026" className="aspect-[3/2]" priority={false} />
          </Reveal>
          <ol className="space-y-6">
            {econet.stages.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 0.12} className="relative border-l border-ink/20 pl-6">
                <span className="absolute -left-[5px] top-2 h-2.5 w-2.5 rounded-full bg-chalk" />
                <p className="smallcaps text-xs text-chalk">{s.n}</p>
                <h3 className="font-display text-2xl font-semibold">
                  <a href={s.repo} className="hover:text-chalk">{s.title}</a>
                </h3>
                <p className="text-ink-soft">{s.note}</p>
              </Reveal>
            ))}
            <Reveal as="li" delay={0.4}>
              <Plate name="econet-panel" alt="Tinevimbo speaking on stage at the Econet E-Novate Expo 2026" caption="and then, on stage to talk about it" className="aspect-[16/10]" tilt={1} />
            </Reveal>
          </ol>
        </div>
        <div className="rule-ornament my-20 font-display italic">✦ and other podiums ✦</div>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {victories.slice(1).map((v, i) => (
            <Reveal as="li" key={v.title} delay={i * 0.1}>
              <Plate name={v.photo} alt={`${v.title}: ${v.result}`} className="aspect-[3/4]" tilt={i % 2 ? 1.2 : -1.2} />
              <p className="mt-4 smallcaps text-xs text-chalk">{v.result}</p>
              <h3 className="font-display text-xl font-semibold leading-tight">{v.title}</h3>
              <p className="text-sm text-ink-soft">{v.where}</p>
            </Reveal>
          ))}
          <Reveal as="li" delay={0.3} className="leaf flex flex-col justify-between p-6">
            <div>
              <p className="font-display text-5xl italic text-chalk">+</p>
              <h3 className="mt-2 font-display text-xl font-semibold">IndabaX Zimbabwe · Zindi · Google Tunix hack · GCI</h3>
              <p className="mt-2 text-sm text-ink-soft">Credit scoring and fraud for Zimbabwe’s banks, audio spoofing detection, and tabular reasoning.</p>
            </div>
            <Link href="/workshop/?theme=all" className="ink-link mt-6 text-sm">See them in the workshop →</Link>
          </Reveal>
        </ul>
      </Folio>

      {/* VIII · LEDGER OF DAYS */}
      <Folio id="ledger" roman="VIII" kicker="The ledger of days" title={<>How the time was spent: research and engineering, <em className="text-chalk">woven together.</em></>}>
        <LedgerOfDays />
      </Folio>

      {/* IX · IMPACT */}
      <Folio id="impact" roman="IX" kicker="Bringing it home" title={<>Built in Harare, for people on slow connections and shared devices.</>}>
        <div className="grid gap-12 md:grid-cols-3">
          <Reveal className="md:col-span-1">
            <p className="font-display text-7xl font-light text-chalk">300+</p>
            <p className="smallcaps text-sm">students · 10 institutions</p>
            <p className="mt-4 text-ink-soft">
              At Educait we shipped LLM features to students, many on slow connections and shared devices. Fixing retrieval and keeping latency low taught me more than any tutorial.
            </p>
            <p className="mt-6 text-ink-soft">
              At the Quantilytix AI Lab, <strong className="font-semibold text-ink">izwi</strong> collects Shona speech offline-first, so a low-resource language gets a voice in AI.
            </p>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 md:col-span-2">
            <Plate name="teaching" alt="Tinevimbo teaching a class about building with AI" caption="teaching" className="aspect-[4/3]" tilt={-1} />
            <Plate name="talk-cloud-symposium" alt="Tinevimbo speaking at a cloud computing symposium" caption="cloud computing symposium" className="row-span-2 aspect-[9/16] md:aspect-auto" tilt={1.2} />
            <Plate name="skills-week" alt="Tinevimbo with the team at AfricaSkillsWeek 2026" caption="AfricaSkillsWeek 2026" className="aspect-[16/9]" />
          </div>
        </div>
      </Folio>

      {/* X · ROADMAP */}
      <Folio id="roadmap" roman="X" kicker="Itinerarium" title={<>The road ahead.</>}>
        <Itinerary />
        <Reveal className="mt-24 text-center">
          <p className="mx-auto max-w-2xl font-display text-3xl italic leading-snug md:text-4xl">
            “Curiosity is the engine. The notebook is just where it leaves marks.”
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/explore/" className="inline-flex items-center gap-3 border border-ink bg-ink px-6 py-3 text-paper transition-colors hover:border-chalk hover:bg-chalk">
              Explore the rest of the codex →
            </Link>
            <a href={site.links.linkedin} className="inline-flex items-center gap-3 border border-ink/40 px-6 py-3 hover:border-chalk hover:text-chalk">
              Say hello on LinkedIn
            </a>
          </div>
        </Reveal>
      </Folio>
    </>
  );
}
