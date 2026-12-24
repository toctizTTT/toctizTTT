import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(OUT_DIR, 'github.json');

const token = process.env.GITHUB_TOKEN;
const usePublic = process.argv.includes('--public');

if (!token && !usePublic) {
  console.log('No GITHUB_TOKEN found. Skipping GitHub GraphQL fetch; render.mjs will use sample data.');
  process.exit(0);
}

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
const username = config.username;

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'profile-cards-fetcher', ...headers }
  });
  if (!res.ok) return null;
  return res.json();
}

function formatCommitDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const gmt7 = new Date(d.getTime() + 7 * 3600 * 1000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dd = String(gmt7.getUTCDate()).padStart(2, '0');
  const mmm = months[gmt7.getUTCMonth()];
  const yyyy = gmt7.getUTCFullYear();
  const hh = String(gmt7.getUTCHours()).padStart(2, '0');
  const min = String(gmt7.getUTCMinutes()).padStart(2, '0');
  return `${dd} ${mmm} ${yyyy} ${hh}:${min} GMT+7`;
}

async function fetchRecentCommits(headers) {
  const repos = await fetchJson(`https://api.github.com/users/${username}/repos?per_page=10&sort=pushed`, headers);
  if (!Array.isArray(repos)) return [];
  const allCommits = [];
  for (const r of repos.filter((x) => !x.private).slice(0, 6)) {
    const commits = await fetchJson(`https://api.github.com/repos/${username}/${r.name}/commits?per_page=4`, headers);
    if (!Array.isArray(commits)) continue;
    for (const c of commits) {
      allCommits.push({
        hash: (c.sha || '').slice(0, 7),
        repo: `${username}/${r.name}`,
        message: (c.commit?.message || '').split('\n')[0],
        isoDate: c.commit?.author?.date || '',
        date: formatCommitDate(c.commit?.author?.date || '')
      });
    }
  }
  allCommits.sort((a, b) => new Date(b.isoDate) - new Date(a.isoDate));
  return allCommits.slice(0, 6);
}

async function fetchPublicCalendar() {
  const res = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: { 'User-Agent': 'profile-cards-fetcher' }
  });
  if (!res.ok) return null;
  const html = await res.text();
  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/);
  const totalContributions = totalMatch ? parseInt(totalMatch[1].replace(/,/g, ''), 10) : 0;

  const levelNames = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
  const dayMatches = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)];
  const dayMap = new Map();
  for (const m of dayMatches) {
    const level = Math.max(0, Math.min(4, parseInt(m[2], 10) || 0));
    dayMap.set(m[1], {
      date: m[1],
      contributionCount: level > 0 ? level : 0,
      contributionLevel: levelNames[level]
    });
  }

  const sortedDays = [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const weeks = [];
  for (let i = 0; i < sortedDays.length; i += 7) {
    weeks.push({ contributionDays: sortedDays.slice(i, i + 7) });
  }
  return { totalContributions, weeks };
}

let payload;

if (token) {
  const query = `
  query($login: String!) {
    user(login: $login) {
      followers { totalCount }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: STARGAZERS, direction: DESC }) {
        totalCount
        nodes {
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node { name color }
            }
          }
        }
      }
    }
  }`;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards-fetcher'
    },
    body: JSON.stringify({ query, variables: { login: username } })
  });
  if (!res.ok) throw new Error(`GitHub GraphQL failed (${res.status}): ${await res.text()}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  const user = json.data?.user;
  if (!user) throw new Error(`GitHub user "${username}" not found.`);

  const contrib = user.contributionsCollection;
  const repos = user.repositories.nodes || [];
  const stars = repos.reduce((acc, r) => acc + (r.stargazerCount || 0), 0);
  const langMap = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langMap.get(name) || { name, color: edge.node.color || '#E1141A', size: 0 };
      prev.size += edge.size || 0;
      langMap.set(name, prev);
    }
  }
  const recentCommits = await fetchRecentCommits({ Authorization: `Bearer ${token}` });

  payload = {
    fetchedAt: new Date().toISOString(),
    username,
    followers: user.followers?.totalCount || 0,
    stats: {
      commits: (contrib.totalCommitContributions || 0) + (contrib.restrictedContributionsCount || 0),
      prs: contrib.totalPullRequestContributions || 0,
      issues: contrib.totalIssueContributions || 0,
      stars,
      repos: user.repositories.totalCount || 0
    },
    calendar: contrib.contributionCalendar,
    languages: [...langMap.values()].sort((a, b) => b.size - a.size),
    recentCommits
  };
} else {
  // Public REST fallback (--public)
  const user = await fetchJson(`https://api.github.com/users/${username}`);
  if (!user) throw new Error(`GitHub user "${username}" not found.`);
  const repos = (await fetchJson(`https://api.github.com/users/${username}/repos?per_page=100`)) || [];
  const ownRepos = repos.filter((r) => !r.fork);
  const stars = ownRepos.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);

  const langMap = new Map();
  let totalRepoCommits = 0;
  const allCommits = [];
  for (const r of ownRepos) {
    const langs = await fetchJson(`https://api.github.com/repos/${username}/${r.name}/languages`);
    if (langs) {
      for (const [name, size] of Object.entries(langs)) {
        const prev = langMap.get(name) || { name, color: '#E1141A', size: 0 };
        prev.size += size;
        langMap.set(name, prev);
      }
    }
    const commits = await fetchJson(`https://api.github.com/repos/${username}/${r.name}/commits?per_page=100`);
    if (Array.isArray(commits)) {
      totalRepoCommits += commits.length;
      for (const c of commits.slice(0, 4)) {
        allCommits.push({
          hash: (c.sha || '').slice(0, 7),
          repo: `${username}/${r.name}`,
          message: (c.commit?.message || '').split('\n')[0],
          isoDate: c.commit?.author?.date || '',
          date: formatCommitDate(c.commit?.author?.date || '')
        });
      }
    }
  }
  allCommits.sort((a, b) => new Date(b.isoDate) - new Date(a.isoDate));
  const recentCommits = allCommits.slice(0, 6);
  const calendar = await fetchPublicCalendar();

  payload = {
    fetchedAt: new Date().toISOString(),
    username,
    followers: user.followers || 0,
    stats: {
      commits: totalRepoCommits,
      prs: 0,
      issues: 0,
      stars,
      repos: user.public_repos || ownRepos.length
    },
    calendar: calendar || { totalContributions: 0, weeks: [] },
    languages: [...langMap.values()].sort((a, b) => b.size - a.size),
    recentCommits
  };
}

await fs.mkdir(OUT_DIR, { recursive: true });
await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2), 'utf8');
console.log(`Saved GitHub data for ${username} to ${OUT_PATH}`);
