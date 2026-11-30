import { validate } from './validate.mjs';

const plugin = await validate();
const openai = plugin.extensions['com.openai'];
const missing = [];
for (const field of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
  const value = openai.interface[field];
  let valid = false;
  try {
    const url = new URL(value);
    valid = url.protocol === 'https:' && !url.username && !url.password;
  } catch { /* Report missing or malformed URLs below. */ }
  if (!valid) missing.push(`Provide a real public HTTPS ${field} in plugin.json.`);
}
const recording = openai.review?.demo_recording_url;
try {
  if (!recording || new URL(recording).protocol !== 'https:') throw new Error('Missing recording');
} catch { missing.push('Provide a reviewer-accessible HTTPS review.demo_recording_url after recording the test cases.'); }

if (missing.length) {
  console.error('Submission metadata is incomplete:');
  for (const item of missing) console.error(`- ${item}`);
  process.exitCode = 1;
} else {
  console.log('Local submission metadata is complete.');
}
console.log('This does not verify URL contents/accessibility, reviewer credentials, test execution, deployed tool annotations, identity/domain verification, or portal scan/review results. Complete SUBMISSION.md before submitting.');
