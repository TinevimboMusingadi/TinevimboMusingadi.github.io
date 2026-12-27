// Build-time fetch of public repos. Falls back to the cached content/github.json if the network fails.
import fs from 'fs';
const USER = 'TinevimboMusingadi';
const OUT = 'content/github.json';
const headers = { 'User-Agent': 'portfolio-site-build', Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function main() {
  const repos = [];
  for (let page = 1; page <= 3; page++) {
    const r = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed&page=${page}`, { headers });
    if (!r.ok) throw new Error(`GitHub API ${r.status}`);
    const batch = await r.json();
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const slim = repos
    .filter((r) => !r.private && r.name !== `${USER}.github.io`)
    .map((r) => ({
      name: r.name,
      description: r.description || '',
      language: r.language || '',
      stars: r.stargazers_count,
      fork: r.fork,
      pushedAt: r.pushed_at,
      url: r.html_url,
      homepage: r.homepage || '',
      topics: r.topics || [],
    }));
  fs.writeFileSync(OUT, JSON.stringify({ fetchedAt: new Date().toISOString(), repos: slim }, null, 2));
  console.log(`github.json: ${slim.length} public repos`);
}

main().catch((e) => {
  if (fs.existsSync(OUT)) console.warn(`GitHub fetch failed (${e.message}); using cached ${OUT}`);
  else { fs.writeFileSync(OUT, JSON.stringify({ fetchedAt: null, repos: [] })); console.warn('GitHub fetch failed; wrote empty list'); }
});
