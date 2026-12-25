/**
 * Development-only demonstration data inspection script for Senior Citizen Care 360°.
 *
 * IMPORTANT:
 * - Never run this against a live production Firebase project with real senior accounts.
 * - All personas (Rajesh Mehta, Sunita Sharma, Prakash Shah, Asha Patel, Vijay Kapoor, Meena Desai)
 *   are 100% fictional demonstration records.
 *
 * Usage:
 *   npx tsx scripts/seed-demo.ts --print-json
 */

import { createInitialDemoPersonas, type DemoPersona } from '../src/data/demoData.ts';

const personas: DemoPersona[] = createInitialDemoPersonas();
const args = process.argv.slice(2);

if (args.includes('--print-json')) {
  const summary = personas.map((persona) => ({
    id: persona.id,
    fullName: persona.label,
    age: persona.age,
    city: persona.dataset.profile?.city || '',
    conditionSummary: persona.conditionSummary,
    relationship: persona.relationshipToDemoFamily,
    measurementsCount: persona.dataset.measurements.length,
    medicationsCount: persona.dataset.medications.length,
    checkinsCount: persona.dataset.checkins.length,
    eyeRecordsCount: persona.dataset.eyeRecords.length,
    appointmentsCount: persona.dataset.appointments.length,
  }));

  console.log(JSON.stringify({ fictionalDemoData: true, personas: summary }, null, 2));
  process.exit(0);
}

console.log(`Senior Citizen Care 360° — Fictional Demo Data Utility
------------------------------------------------------
To keep real user accounts strictly clean and private, fictional data is
loaded only inside the isolated "Try Live Demo" sandbox in the browser.

Available personas (${personas.length}):
${personas.map((p) => `  • ${p.label} (${p.age}, ${p.dataset.profile?.city || 'India'}) — ${p.conditionSummary}`).join('\n')}

Run with --print-json to inspect the structured fictional dataset summary.
`);
