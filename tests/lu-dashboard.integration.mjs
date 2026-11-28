import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'

const baseUrl = process.env.LU_TEST_BASE_URL ?? 'http://127.0.0.1:5056'
const apiKey = randomUUID()
const database = process.env.LU_TEST_DATABASE ?? 'RTCareFlow_LuIntegration'
const container = process.env.LU_TEST_SQL_CONTAINER ?? 'rt-careflow-mssql-1'
const post = '/public/v1/lu-aktivity'
const dashboardPath = '/api/v1/lu-dashboard'
const hash = createHash('sha256').update(apiKey).digest('hex')

// Start the Development API at LU_TEST_BASE_URL using LU_TEST_DATABASE, then
// run node tests/lu-dashboard.integration.mjs. The password stays in Podman.
if (!/^RTCareFlow_LuIntegration\w*$/.test(database)) {
  throw new Error('Use a dedicated RTCareFlow_LuIntegration database')
}

function sql(query) {
  const settings = 'SET NOCOUNT ON; SET ANSI_NULLS ON; SET ANSI_WARNINGS ON; SET ANSI_PADDING ON; ' +
    'SET QUOTED_IDENTIFIER ON; SET CONCAT_NULL_YIELDS_NULL ON; SET ARITHABORT ON; SET NUMERIC_ROUNDABORT OFF;'
  return execFileSync('podman', [
    'exec', container, 'sh', '-c',
    '/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -r 1 -h -1 -W -d "$1" -Q "$2"',
    'lu-integration', database, `${settings} ${query.replace(/\n\s*/g, ' ')}`
  ], { encoding: 'utf8' }).trim()
}

function send(rows, key = apiKey) {
  return fetch(baseUrl + post, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key && { 'X-Api-Key': key }) },
    body: JSON.stringify(rows)
  })
}

const appointment = (overrides = {}) => ({
  AppointmentDateTime: '2026-11-10T07:00:00.123+01:00',
  ActivityNameENU: '2_Daily Treatment',
  DimPatientID: 101,
  AppointmentStatus: 'Open',
  MachineId: 'TrueBeam_LU1',
  ...overrides
})

const countFor = id => Number(sql(`SELECT COUNT(*) FROM dbo.LuAktivita WHERE DimPatientID = ${id}`))

before(() => {
  sql(`DELETE FROM dbo.LuAktivita WHERE DimPatientID IN (101, 102, 103, 104, 105, 106, 202, 301, 302, 303, 304);
       INSERT INTO dbo.ApiKlic (Name, KeyHash, Aktivni) VALUES (N'LU integration', '${hash}', 1);`)
})

after(() => {
  sql(`DELETE FROM dbo.ApiKlic WHERE KeyHash = '${hash}';`)
})

test('incremental webhook validates the full batch and upserts concurrent replays', async () => {
  assert.equal((await send([appointment()], '')).status, 401)

  const repeated = await Promise.all([send([appointment()]), send([appointment()])])
  for (const response of repeated) {
    assert.equal(response.status, 202, await response.clone().text())
  }
  assert.equal(countFor(101), 1)

  const equivalent = appointment({
    AppointmentDateTime: '2026-11-10T06:00:00.123Z', AppointmentStatus: 'Completed'
  })
  assert.equal((await send([equivalent])).status, 202)
  assert.equal(countFor(101), 1)
  assert.equal(sql('SELECT AppointmentStatus FROM dbo.LuAktivita WHERE DimPatientID = 101'), 'Completed')

  assert.equal((await send([appointment({ AppointmentDateTime: '2026-11-10T06:00:00.124Z' })])).status, 202)
  assert.equal(countFor(101), 2)
  assert.equal(sql("SELECT COUNT(*) FROM dbo.LuAktivita WHERE DimPatientID = 101 AND AppointmentStatus = 'Completed'"), '1')

  const valid = appointment({ DimPatientID: 202 })
  const invalidRows = [
    null,
    appointment({ AppointmentStatus: 'Cancelled' }),
    appointment({ ActivityNameENU: null, AppointmentStatus: null }),
    appointment({ ActivityNameENU: 'Overeni' }),
    appointment({ MachineId: '   ' }),
    appointment({ AppointmentDateTime: '2026-11-10T07:00:00' }),
    { ...valid, AppointmentStatus: 'Completed' }
  ]
  for (const invalid of invalidRows) {
    const response = await send([valid, invalid])
    assert.equal(response.status, 400, await response.clone().text())
    assert.ok((await response.json()).errors['[1]'])
  }
  assert.equal(countFor(202), 0)

  const legacy = await send([{
    AppointmentDateTime: '2026-11-10T07:00:00Z',
    ActivityName: 'RT Treatment',
    DimPatientID: 105,
    MachineId: 'LINAC-1'
  }])
  assert.equal(legacy.status, 202)
  assert.equal(sql('SELECT Nazev FROM dbo.LuAktivita WHERE DimPatientID = 105 AND AppointmentStatus IS NULL'), 'RT Treatment')
  assert.equal((await send([{ AppointmentDateTime: '2026-11-10T07:00:00Z', DimPatientID: 106 }])).status, 202)
})

async function getToken() {
  const users = await fetch(baseUrl + '/api/v1/auth/dev-users').then(response => response.json())
  const response = await fetch(baseUrl + '/api/v1/auth/dev-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ UzivatelId: users[0].uzivatelID })
  })
  assert.equal(response.status, 200)
  return (await response.json()).token
}

const dashboard = (date, token) => fetch(`${baseUrl}${dashboardPath}?date=${date}`, {
  headers: token ? { Authorization: `Bearer ${token}` } : {}
})

test('authenticated dashboard counts distinct patients and follows an incremental status change', async () => {
  const date = '2026-11-10'
  assert.equal((await dashboard(date)).status, 401)
  const token = await getToken()
  assert.equal((await dashboard('11-10-2026', token)).status, 400)
  assert.equal((await dashboard('9999-12-31', token)).status, 400)

  sql('DELETE FROM dbo.LuAktivita WHERE DimPatientID IN (101, 102, 103, 104, 105)')
  const rows = [
    appointment({ AppointmentStatus: 'Completed' }),
    appointment({ AppointmentDateTime: '2026-11-10T08:00:00+01:00', ActivityNameENU: '1_New Start' }),
    appointment({ DimPatientID: 102, AppointmentDateTime: '2026-11-10T09:00:00+01:00', ActivityNameENU: '10_SBRT', AppointmentStatus: 'Completed' }),
    appointment({ MachineId: 'TrueBeam_LU2', ActivityNameENU: '8_ RT DETI', AppointmentStatus: 'Completed' }),
    appointment({ DimPatientID: 103, AppointmentDateTime: '2026-11-10T18:00:00+01:00', ActivityNameENU: 'Patient On Break' }),
    appointment({ DimPatientID: 104, AppointmentDateTime: '2026-11-10T19:00:00+01:00', ActivityNameENU: 'Service' })
  ]
  const posted = await send(rows)
  assert.equal(posted.status, 202, await posted.clone().text())
  sql(`INSERT INTO dbo.LuAktivita (AppointmentDateTime, Nazev, DimPatientID, MachineId, AppointmentStatus)
       VALUES ('2026-11-10T23:00:00', N'2_Daily Treatment', 105, N'TrueBeam_LU1', NULL),
              ('2026-11-10T06:00:00.123', N'2_Daily Treatment ', 101, N'TrueBeam_LU1', N'Open'),
              ('2026-11-10T06:00:00.123', N'2_Daily Treatment ', 101, N'TrueBeam_LU1', N'Open');`)

  const response = await dashboard(date, token)
  assert.equal(response.status, 200)
  const data = await response.json()
  assert.deepEqual(data.dates, ['2026-11-08', '2026-11-09', date, '2026-11-11', '2026-11-12'])
  assert.deepEqual(data.kpis, {
    treatmentPatients: 2, newSetups: 1, pediatricPatients: 1,
    stereotacticPatients: 1, interruptedPatients: 1
  })
  assert.deepEqual(data.machines.map(machine => machine.machineId), ['LU1', 'LU2', 'LU3', 'LU4', 'LU5'])
  assert.deepEqual(data.machines.map(machine => [machine.completedPatients, machine.remainingPatients]),
    [[1, 1], [1, 0], [0, 0], [0, 0], [0, 0]])
  assert.deepEqual(data.machines[0].days[2], {
    date, patientCount: 2, firstScheduledTime: '07:00', lastScheduledTime: '09:00'
  })
  assert.deepEqual(data.machines[0].days[3], { date: '2026-11-11', patientCount: 0 })
  assert.doesNotMatch(JSON.stringify(data), /dimPatientId/i)

  const update = { ...rows[1], AppointmentStatus: 'Completed' }
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await send([update])).status, 202)
    const updated = await (await dashboard(date, token)).json()
    assert.deepEqual(updated.kpis, data.kpis)
    assert.deepEqual(updated.machines[0], {
      ...data.machines[0], completedPatients: 2, remainingPatients: 0
    })
    assert.equal(sql('SELECT COUNT(*) FROM dbo.LuAktivita WHERE DimPatientID = 101 AND IsAriaFeedAppointment = 1'), '3')
  }
})

test('Prague calendar days cover both daylight-saving changes', async () => {
  const token = await getToken()
  const rows = [
    appointment({ DimPatientID: 301, AppointmentDateTime: '2026-03-28T22:59:00Z' }),
    appointment({ DimPatientID: 302, AppointmentDateTime: '2026-03-28T23:00:00Z' }),
    appointment({ DimPatientID: 303, AppointmentDateTime: '2026-10-25T00:30:00Z' }),
    appointment({ DimPatientID: 304, AppointmentDateTime: '2026-10-25T01:30:00Z' })
  ]
  const posted = await send(rows)
  assert.equal(posted.status, 202, await posted.clone().text())
  const spring = await (await dashboard('2026-03-29', token)).json()
  assert.equal(spring.machines[0].days[1].patientCount, 1)
  assert.deepEqual(spring.machines[0].days[2], {
    date: '2026-03-29', patientCount: 1, firstScheduledTime: '00:00', lastScheduledTime: '00:00'
  })
  const autumn = await (await dashboard('2026-10-25', token)).json()
  assert.deepEqual(autumn.machines[0].days[2], {
    date: '2026-10-25', patientCount: 2, firstScheduledTime: '02:30', lastScheduledTime: '02:30'
  })
})

test('an external machine ID is registered once and its stored appointments follow the codebook name', async () => {
  const externalID = 'Demo_External_LU'
  const patientId = 405
  const date = '2026-11-20'
  const row = appointment({
    MachineId: externalID, DimPatientID: patientId, AppointmentDateTime: `${date}T08:00:00+01:00`
  })
  const token = await getToken()
  const codebook = baseUrl + '/api/v1/codebooks/urychlovace'
  const headers = { Authorization: `Bearer ${token}` }
  const clean = () => {
    sql(`DELETE FROM dbo.LuAktivita WHERE DimPatientID = ${patientId}; DELETE FROM dbo.Urychlovac WHERE ExternalID = N'${externalID}';`)
  }
  clean()
  try {
    const responses = await Promise.all([send([row]), send([row])])
    for (const response of responses) assert.equal(response.status, 202, await response.clone().text())
    assert.equal(countFor(patientId), 1)

    const machines = await (await fetch(codebook, { headers })).json()
    const matches = machines.filter(machine => machine.externalID === externalID)
    assert.equal(matches.length, 1)
    assert.equal(matches[0].name, '')
    assert.equal(matches[0].aktivni, false)
    assert.equal(machines.find(machine => machine.externalID === 'TrueBeam_LU3').name, 'LU3')

    const beforeMapping = await (await dashboard(date, token)).json()
    assert.equal(beforeMapping.kpis.treatmentPatients, 0)
    assert.equal(beforeMapping.machines.length, 5)

    const saved = await fetch(`${codebook}/${matches[0].urychlovacID}`, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'LU6', aktivni: true })
    })
    assert.equal(saved.status, 200, await saved.clone().text())
    const mapped = await (await dashboard(date, token)).json()
    assert.equal(mapped.kpis.treatmentPatients, 1)
    assert.equal(mapped.machines.find(machine => machine.machineId === 'LU6').remainingPatients, 1)
  } finally {
    clean()
  }
})
