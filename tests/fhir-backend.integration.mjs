import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import test from 'node:test'

const app = process.env.RTCAREFLOW_TEST_APP ?? 'http://127.0.0.1:5058'
const fhir = process.env.RTCAREFLOW_TEST_FHIR_URL ?? 'http://127.0.0.1:52773/fhir/r4'
const dataset = process.env.RTCAREFLOW_TEST_DATASET
const auth = 'Basic ' + Buffer.from(`${process.env.Fhir__Username ?? 'SuperUser'}:${process.env.Fhir__Password ?? 'SYS'}`).toString('base64')
if (!dataset?.startsWith('rtcf-test-')) throw new Error('Use a dedicated rtcf-test- dataset and SQLite file.')

const invoke = (base, path, options, headers) => fetch(base + path, {
  ...options, headers: { ...headers, ...options?.headers },
})
const record = (path, options) => invoke(fhir, '/' + path, options, {
  Accept: 'application/fhir+json', Authorization: auth, 'Content-Type': 'application/fhir+json',
})

test('application writes appear on FHIR, and FHIR edits appear in the application', async () => {
  const users = await invoke(app, '/api/v1/auth/dev-users')
  assert.equal(users.status, 200)
  const [{ uzivatelID }] = await users.json()
  const login = await invoke(app, '/api/v1/auth/dev-token', {
    method: 'POST', body: JSON.stringify({ uzivatelId: uzivatelID }),
  }, { 'Content-Type': 'application/json' })
  assert.equal(login.status, 200)
  const { token } = await login.json()
  const patient = (path = '', options) => invoke(app, '/api/v1/pacienti' + path, options, {
    Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
  })
  const created = await patient('', {
    method: 'POST',
    body: JSON.stringify({ firstName: 'Jiří', lastName: 'FHIRSmoke', rodneCislo: '900101' + randomInt(1000, 10000) }),
  })
  assert.equal(created.status, 201, await created.clone().text())
  const { pacientID } = await created.json()
  const endpoint = `Patient/${dataset}-patient-${pacientID}`
  try {
    const remote = await record(endpoint)
    assert.equal(remote.status, 200)
    const resource = await remote.json()
    assert.equal(resource.name[0].family, 'FHIRSmoke')
    resource.name[0].family = 'FHIRExternallyEdited'
    resource.name[0].given.push('Second Given')
    resource.name.push({ use: 'nickname', given: ['Nickname'] })
    resource.birthDate = '1990-01-01'
    const changed = await record(endpoint, {
      method: 'PUT', body: JSON.stringify(resource),
      headers: { 'If-Match': `W/"${resource.meta.versionId}"` },
    })
    assert.equal(changed.status, 200, await changed.clone().text())

    const shown = await patient('/' + pacientID)
    assert.equal(shown.status, 200)
    assert.equal((await shown.json()).lastName, 'FHIRExternallyEdited')

    const appEdit = await patient('/' + pacientID, {
      method: 'PUT',
      body: JSON.stringify({ pacientId: pacientID, firstName: 'Jiří', lastName: 'AppEdited' }),
    })
    assert.equal(appEdit.status, 200, await appEdit.clone().text())
    const edited = await (await record(endpoint)).json()
    assert.equal(edited.name[0].family, 'AppEdited')
    assert.deepEqual(edited.name[0].given, ['Jiří', 'Second Given'])
    assert.equal(edited.name[1].given[0], 'Nickname')
    assert.equal(edited.birthDate, '1990-01-01')
  } finally {
    const stored = await record(endpoint)
    if (stored.ok) {
      const resource = await stored.json()
      const removed = await record(endpoint, {
        method: 'DELETE', headers: { 'If-Match': `W/"${resource.meta.versionId}"` },
      })
      assert.ok([200, 204].includes(removed.status), await removed.clone().text())
    }
  }
  assert.ok([404, 410].includes((await record(endpoint)).status))
  assert.equal((await patient('/' + pacientID)).status, 404)
})
