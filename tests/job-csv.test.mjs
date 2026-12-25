import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { COLUMNS, readJobs } from '../lib/job-csv.mjs';

const today = '2026-12-25';

test('reads quoted cells and leaves empty facts out', () => {
  const { jobs, problems } = readJobs(
    'title,company,country,url,salary_min,salary_currency,required_certifications,description\r\n' +
      'ESL Teacher,"ABC, Hanoi",Vietnam,https://example.com/1,"1,500",USD,TEFL; CELTA,"Line one\r\nsays ""hi"""\r\n' +
      'Tutor,XYZ,Japan,https://example.com/2,,,,\r\n',
    today
  );
  assert.deepEqual(problems, []);
  assert.deepEqual(jobs[0], {
    title: 'ESL Teacher', company: 'ABC, Hanoi', country: 'Vietnam', url: 'https://example.com/1',
    salary_min: 1500, salary_currency: 'USD', required_certifications: ['TEFL', 'CELTA'],
    description: 'Line one\nsays "hi"'
  });
  assert.deepEqual(jobs[1], { title: 'Tutor', company: 'XYZ', country: 'Japan', url: 'https://example.com/2' });
});

test('reports bad rows instead of importing them', () => {
  const { jobs, problems } = readJobs(
    'title,company,country,url,salary_min,salary_max,application_deadline\n' +
      'A,B,,javascript:alert(1),20,10,2026-01-01\nA,B,C,https://x.example,about 20,,31/01/2027\n',
    today
  );
  assert.equal(jobs.length, 0);
  assert.match(problems[0], /country is empty; url must start.*higher than.*currency is empty.*has passed/);
  assert.match(problems[1], /salary_min must be a whole number; application_deadline must look like/);
});

test('refuses files with the wrong columns', () => {
  assert.throws(() => readJobs('title,company\nA,B\n'), /Missing columns: country, url/);
  assert.throws(() => readJobs('title,company,country,url,pay\n'), /Unknown columns: pay/);
});

test('the template has every column', async () => {
  const header = (await readFile(new URL('../scripts/jobs-template.csv', import.meta.url), 'utf8')).trim().split(',');
  assert.deepEqual([...header].sort(), [...COLUMNS].sort());
});
