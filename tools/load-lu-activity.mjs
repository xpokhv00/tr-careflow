#!/usr/bin/env node
// Loads the mentor's ARIA export (PatientActivity.csv) into the LU dashboard through the
// public feed POST /public/v1/lu-aktivity — the same way ARIA would send it: one batch per day.
//
// Usage:
//   node tools/load-lu-activity.mjs <path-to-PatientActivity.csv> [--url http://localhost:5000] [--key <api key>] [--dry-run]
//   (the key can also come from the LU_API_KEY environment variable)
//
// Re-running is safe: the feed upserts by (time, activity, patient, machine), so rows are not duplicated.

import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const file = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1]?.startsWith('--') !== true)
const baseUrl = (opt('--url') ?? 'http://localhost:5000').replace(/\/$/, '')
const apiKey = opt('--key') ?? process.env.LU_API_KEY
const dryRun = args.includes('--dry-run')

if (!file || (!apiKey && !dryRun)) {
  console.error('Usage: node tools/load-lu-activity.mjs <PatientActivity.csv> [--url ...] [--key <api key>] [--dry-run]')
  process.exit(1)
}

// --- What the feed accepts (mirrors LuActivityCatalog on the server) -------------------------
const ACTIVITIES = new Set([
  '0_New Start CT', '1_New Start', '10_SBRT', '10_STX', '11_STX hlava', '2_Daily Treatment',
  '3_Boost Treatment', '4_ZMENA KURZU', '5_NESTANDARDNI FRAKCIONACE', '8_ RT DETI',
  '9_PREPLANOVANY PAC.', '90_TBI', 'Service', 'Patient On Break',
])
const STATUSES = new Set(['Completed', 'In Progress', 'Open'])
// Statuses in the export that are not part of the agreed feed contract.
const STATUS_MAP = { 'Pt. CompltFinish': 'Completed' } // patient completed / finished → completed
const MACHINES = new Set(['TrueBeam_LU1', 'TrueBeam_LU2', 'TrueBeam_LU3', 'TrueBeam_LU4', 'TrueBeam_LU5'])

// --- Time: the export has US local Prague time ("11/10/2026 7:00:00 AM"); the feed wants ISO with offset.
const offsetFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Prague', timeZoneName: 'longOffset' })
function pragueOffset(y, m, d, h, mi) {
  const name = offsetFmt.formatToParts(new Date(Date.UTC(y, m - 1, d, h, mi)))
    .find(p => p.type === 'timeZoneName').value // e.g. "GMT+01:00"
  return name === 'GMT' ? '+00:00' : name.slice(3)
}
const pad = n => String(n).padStart(2, '0')
function toIso(us) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) (AM|PM)$/.exec(us?.trim() ?? '')
  if (!m) return null
  let [, mo, d, y, h, mi, s, ap] = m
  h = Number(h) % 12 + (ap === 'PM' ? 12 : 0)
  const date = `${y}-${pad(mo)}-${pad(d)}`
  return { day: date, iso: `${date}T${pad(h)}:${mi}:${s}${pragueOffset(+y, +mo, +d, h, +mi)}` }
}

// --- Read CSV -------------------------------------------------------------------------------
const lines = readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim())
const header = lines[0].split(',')
// Exports differ slightly: the activity column is "ActivityNameENU" in one and "ActivityNameENU1" in another.
const col = (...names) => {
  const i = header.findIndex(h => names.includes(h.trim()))
  if (i < 0) throw new Error(`Column ${names.join(' / ')} not found in CSV header`)
  return i
}
const C = {
  time: col('AppointmentDateTime'), activity: col('ActivityNameENU', 'ActivityNameENU1'), patient: col('DimPatientID'),
  status: col('AppointmentStatus'), machine: col('MachineId'),
}

const skipped = {}
const skip = reason => { skipped[reason] = (skipped[reason] ?? 0) + 1 }
const mapped = {}
const byDay = new Map()

for (const line of lines.slice(1)) {
  const v = line.split(',')
  const t = toIso(v[C.time])
  if (!t) { skip('unreadable time'); continue }
  const activity = v[C.activity]?.trim()
  if (!ACTIVITIES.has(activity)) { skip(`activity "${activity}" not in codebook`); continue }
  let status = v[C.status]?.trim()
  if (STATUS_MAP[status]) { mapped[`${status} → ${STATUS_MAP[status]}`] = (mapped[`${status} → ${STATUS_MAP[status]}`] ?? 0) + 1; status = STATUS_MAP[status] }
  if (!STATUSES.has(status)) { skip(`status "${status}"`); continue }
  const machine = v[C.machine]?.trim()
  if (!MACHINES.has(machine)) { skip(`machine "${machine}"`); continue }
  const patient = Number(v[C.patient])
  if (!Number.isInteger(patient) || patient <= 0) { skip('invalid patient id'); continue }

  // One appointment = time + activity + patient + machine (the feed's key). Keep the last status.
  const row = { AppointmentDateTime: t.iso, ActivityNameENU: activity, DimPatientID: patient, AppointmentStatus: status, MachineId: machine }
  const key = `${t.iso}|${activity}|${patient}|${machine}`
  if (!byDay.has(t.day)) byDay.set(t.day, new Map())
  byDay.get(t.day).set(key, row)
}

// --- Send, one batch per day ----------------------------------------------------------------
let sent = 0, failed = 0
for (const [day, rows] of [...byDay].sort(([a], [b]) => a.localeCompare(b))) {
  const batch = [...rows.values()]
  if (dryRun) { console.log(`${day}: ${batch.length} rows (dry run)`); sent += batch.length; continue }
  const res = await fetch(`${baseUrl}/public/v1/lu-aktivity`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey },
    body: JSON.stringify(batch),
  })
  if (res.ok) {
    sent += batch.length
    console.log(`${day}: ${batch.length} rows ✓`)
  } else {
    failed += batch.length
    console.error(`${day}: ${batch.length} rows ✗ HTTP ${res.status} ${(await res.text()).slice(0, 300)}`)
  }
}

console.log(`\nSent ${sent} rows in ${byDay.size} daily batches${failed ? `, FAILED ${failed}` : ''}.`)
if (Object.keys(mapped).length) console.log('Mapped:', mapped)
if (Object.keys(skipped).length) console.log('Skipped:', skipped)
process.exit(failed ? 1 : 0)
