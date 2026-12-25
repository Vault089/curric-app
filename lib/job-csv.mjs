// Reads a spreadsheet of jobs saved as CSV. Reports problems instead of guessing.

const NUMBERS = ['salary_min', 'salary_max', 'min_experience'];
const DATES = ['start_date', 'application_deadline'];
const TEXT = [
  'title', 'company', 'country', 'city', 'url', 'source', 'job_type', 'subject', 'grade_level',
  'salary_currency', 'required_education', 'required_certifications', 'description'
];
export const COLUMNS = [...TEXT, ...NUMBERS, ...DATES];
const REQUIRED = ['title', 'company', 'country', 'url'];

/** Splits CSV text into rows of cells, including quoted cells with commas and line breaks. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (input[i + 1] === '"') cell += input[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (quoted) throw new Error('A quoted cell is never closed');
  if (cell || row.length) rows.push([...row, cell]);
  return rows.filter((cells) => cells.some((value) => value.trim()));
}

/** Turns CSV text into jobs for /api/jobs/ingest, plus a list of problems by line. */
export function readJobs(text, today = new Date().toISOString().slice(0, 10)) {
  const [header = [], ...rows] = parseCsv(text);
  const names = header.map((name) => name.trim().toLowerCase());
  const missing = REQUIRED.filter((name) => !names.includes(name));
  const unknown = names.filter((name) => !COLUMNS.includes(name));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`);
  if (unknown.length) throw new Error(`Unknown columns: ${unknown.join(', ')}`);

  const jobs = [];
  const problems = [];
  rows.forEach((cells, index) => {
    const job = {};
    const errors = [];
    names.forEach((name, column) => {
      const value = (cells[column] ?? '').trim();
      if (!value) return;
      if (NUMBERS.includes(name)) {
        const number = Number(value.replace(/,/g, ''));
        if (Number.isInteger(number) && number >= 0) job[name] = number;
        else errors.push(`${name} must be a whole number`);
      } else if (DATES.includes(name)) {
        const date = new Date(`${value}T00:00:00Z`);
        if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)) job[name] = value;
        else errors.push(`${name} must look like 2027-01-31`);
      } else if (name === 'required_certifications') {
        job[name] = value.split(';').map((item) => item.trim()).filter(Boolean);
      } else job[name] = value;
    });

    for (const name of REQUIRED) if (!job[name]) errors.push(`${name} is empty`);
    if (job.url && !/^https?:\/\//i.test(job.url)) errors.push('url must start with http:// or https://');
    if (job.salary_min > job.salary_max) errors.push('salary_min is higher than salary_max');
    if ((job.salary_min || job.salary_max) && !job.salary_currency) errors.push('salary_currency is empty');
    if (job.application_deadline < today) errors.push('application_deadline has passed');

    if (errors.length) problems.push(`Job ${index + 1} (${job.title ?? 'no title'}): ${errors.join('; ')}`);
    else jobs.push(job);
  });
  return { jobs, problems };
}
