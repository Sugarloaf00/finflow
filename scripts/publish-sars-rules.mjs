import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

async function main() {
  const appletCfg = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'firebase-applet-config.json'), 'utf8')
  );
  const rulesJson = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config', 'sa-tax-rules.json'), 'utf8')
  );

  const cfgPath = path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json');
  if (!fs.existsSync(cfgPath)) {
    throw new Error('Firebase CLI credentials not found. Run: npx -y firebase-tools@latest login');
  }
  const fbCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const accessToken = fbCfg?.tokens?.access_token;
  if (!accessToken) {
    throw new Error('Missing Firebase CLI access_token. Run: npx -y firebase-tools@latest login');
  }

  const projectId = appletCfg.projectId;
  const dbId = appletCfg.firestoreDatabaseId || '(default)';
  const endpoint = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/config/saTaxRules`;

  const fields = {};
  for (const [k, v] of Object.entries(rulesJson)) {
    fields[k] = toFirestoreValue(v);
  }

  const res = await fetch(endpoint, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Firestore publish failed (${res.status}): ${body.slice(0, 300)}`);
  }

  console.log(
    `[FinFlow SARS Sync] Published ${rulesJson.taxYearLabel} (v${rulesJson.version}) to projects/${projectId}/databases/${dbId}/documents/config/saTaxRules`
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
