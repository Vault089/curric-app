// Adds jobs from a CSV file to the site. Each one links to the original advert.
//
//   node --env-file=.env.local scripts/import-jobs.mjs jobs.csv          checks the file only
//   node --env-file=.env.local scripts/import-jobs.mjs jobs.csv --send   adds the jobs
//
// Needs NEXT_PUBLIC_APP_URL and INGEST_API_KEY. See scripts/jobs-template.csv.
import { readFile } from 'node:fs/promises';
import { readJobs } from '../lib/job-csv.mjs';

const [file, flag] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node --env-file=.env.local scripts/import-jobs.mjs jobs.csv [--send]');
  process.exit(1);
}

const { jobs, problems } = readJobs(await readFile(file, 'utf8'));
problems.forEach((problem) => console.error(problem));
console.log(`${jobs.length} ready, ${problems.length} with problems`);
if (problems.length) {
  console.error('Nothing sent. Fix the problems first.');
  process.exit(1);
}
if (flag !== '--send') {
  console.log('Nothing sent. Add --send to add these jobs.');
  process.exit(0);
}

const { NEXT_PUBLIC_APP_URL: site, INGEST_API_KEY: key } = process.env;
if (!site || !key) {
  console.error('Set NEXT_PUBLIC_APP_URL and INGEST_API_KEY first.');
  process.exit(1);
}

let failed = false;
for (let start = 0; start < jobs.length; start += 10) {
  const response = await fetch(new URL('/api/jobs/ingest', site), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(jobs.slice(start, start + 10))
  });
  if (!response.ok) {
    console.error(`The site refused the jobs: HTTP ${response.status}`);
    process.exit(1);
  }
  for (const result of (await response.json()).results) {
    if (result.error) failed = true;
    console.log(`${result.created ? 'added' : result.duplicate ? 'already there' : 'FAILED'}  ${result.job}${result.error ? `: ${result.error}` : ''}`);
  }
}
if (failed) process.exitCode = 1;
