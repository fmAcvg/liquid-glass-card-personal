import assert from 'node:assert/strict'
import { test } from 'node:test'
import { careerFromSnapshot } from '../src/lib/linkedin.ts'

const position = (fields: Record<string, string>) => ({
  'Title': '', 'Company Name': '', 'Description': '', 'Location': '', 'Started On': '', 'Finished On': '', ...fields,
})
const response = (rows: unknown[]) => ({ elements: [{ snapshotDomain: 'POSITIONS', snapshotData: rows }] })

test('groups consecutive roles at the same company and keeps API strings verbatim', () => {
  const stations = careerFromSnapshot(response([
    position({ 'Title': 'Rotation 1', 'Company Name': 'SAP', 'Started On': 'Oct 2026', 'Description': '- One\n- Two' }),
    position({ 'Title': 'STAR Student', 'Company Name': 'SAP', 'Location': 'Вальдорф', 'Started On': 'Sep 2026' }),
    position({ 'Title': 'Schüler', 'Company Name': 'Ernst-Abbe-Gymnasium', 'Started On': 'Aug 2014', 'Finished On': 'Jun 2026' }),
  ]))
  assert.equal(stations.length, 2)
  assert.equal(stations[0].company, 'SAP')
  assert.deepEqual(stations[0].roles.map(role => role.title), ['Rotation 1', 'STAR Student'])
  assert.equal(stations[0].roles[1].location, 'Вальдорф')
  assert.equal(stations[0].roles[0].description, '- One\n- Two')
  assert.equal(stations[0].current, true)
  assert.equal(stations[0].range, 'Sep 2026 – present')
  assert.equal(stations[1].current, false)
  assert.equal(stations[1].range, 'Aug 2014 – Jun 2026')
})

test('sorts newest first regardless of API order and handles year-only dates', () => {
  const stations = careerFromSnapshot(response([
    position({ 'Title': 'Old', 'Company Name': 'A', 'Started On': '2019', 'Finished On': '2020' }),
    position({ 'Title': 'New', 'Company Name': 'B', 'Started On': 'Mar 2025', 'Finished On': 'Apr 2025' }),
    position({ 'Title': 'Now', 'Company Name': 'C', 'Started On': 'Jan 2026' }),
  ]))
  assert.deepEqual(stations.map(station => station.roles[0].title), ['Now', 'New', 'Old'])
  assert.equal(stations[2].range, '2019 – 2020')
})

test('does not merge the same company when another employer lies in between', () => {
  const stations = careerFromSnapshot(response([
    position({ 'Title': 'Return', 'Company Name': 'SAP', 'Started On': 'Jan 2026' }),
    position({ 'Title': 'Elsewhere', 'Company Name': 'Other', 'Started On': 'Jan 2025', 'Finished On': 'Dec 2025' }),
    position({ 'Title': 'First', 'Company Name': 'SAP', 'Started On': 'Jan 2024', 'Finished On': 'Dec 2024' }),
  ]))
  assert.deepEqual(stations.map(station => station.company), ['SAP', 'Other', 'SAP'])
})

test('ignores malformed responses and rows instead of crashing the page', () => {
  assert.deepEqual(careerFromSnapshot(null), [])
  assert.deepEqual(careerFromSnapshot({ message: 'Unauthorized' }), [])
  assert.deepEqual(careerFromSnapshot({ elements: [{ snapshotDomain: 'SKILLS', snapshotData: [{ Name: 'X' }] }] }), [])
  const stations = careerFromSnapshot(response([42, null, { Title: 7 }, position({ 'Title': 'Valid', 'Company Name': 'SAP', 'Started On': 'bad date' })]))
  assert.equal(stations.length, 1)
  assert.equal(stations[0].range, 'bad date – present')
})
