// Ejecutar: node --test motor.test.mjs
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const codigo = html.match(/<script id="motor">([\s\S]*?)<\/script>/)[1]
const { aCentavos, desglosar, calcularFolio, desayunoFuera, AJUSTES } = new Function(`${codigo}; return { aCentavos, desglosar, calcularFolio, desayunoFuera, AJUSTES }`)()
const hab = (monto, incluye) => ({ concepto: 'habitacion', monto, incluye })
const nums = ({ neto, vat, isr, total }) => [neto, vat, isr, total]
const folio = (d) => ({ llegada: '2026-12-30', noches: 3, tarifa: 100000, incluye: false, paquete: false, desayuno: 0, personas: 1, desIncluye: false, tarifas: {}, movs: [], ...d })

test('tarifa con impuestos incluidos', () => {
  assert.deepEqual(nums(desglosar([hab(118000, true)], AJUSTES)), [100000, 16000, 2000, 118000])
})
test('neto + VAT + ISR reproduce siempre la tarifa capturada', () => {
  for (let c = 0; c < 400000; c++) {
    const r = desglosar([hab(c, true)], AJUSTES)
    assert.equal(r.neto + r.vat + r.isr, c)
    assert.ok(Math.abs(r.isr - r.neto * 0.02) <= 1.5 && r.isr >= 0, `ISR de ${c}`)
  }
})
test('paquete: suma habitación y desayuno antes de gravar', () => {
  const r = desglosar([hab(100000, false), { concepto: 'desayuno', monto: 50000, incluye: false }], AJUSTES)
  assert.deepEqual(nums(r), [150000, 24000, 3000, 177000])
})
test('concepto sin ISR paga solo VAT', () => {
  const aj = { ...AJUSTES, conIsr: { ...AJUSTES.conIsr, bar47: false } }
  assert.deepEqual(nums(desglosar([{ concepto: 'bar47', monto: 10000, incluye: false }], aj)), [10000, 1600, 0, 11600])
  assert.deepEqual(nums(desglosar([{ concepto: 'bar47', monto: 11600, incluye: true }], aj)), [10000, 1600, 0, 11600])
})
test('el saldo no liquidado pasa al día siguiente y el pago lo descuenta', () => {
  const r = calcularFolio(folio({ movs: [{ dia: 1, tipo: 'enxebre', monto: 20000, incluye: false }, { dia: 1, tipo: 'pago', monto: 259600 }] }), AJUSTES)
  assert.deepEqual(r.filas.map((x) => x.saldo), [118000, 0, 118000])
  assert.equal(r.filas[1].anterior, 118000)
  assert.deepEqual(r.filas.map((x) => x.fecha), ['2026-12-30', '2026-12-31', '2027-01-01'])
})
test('tarifa distinta por noche y consumo el día de salida', () => {
  const r = calcularFolio(folio({ noches: 2, tarifas: { 1: 200000 }, movs: [{ dia: 2, tipo: 'bar47', monto: 10000, incluye: false }] }), AJUSTES)
  assert.deepEqual(r.filas.map((x) => x.total), [118000, 236000, 11800])
  assert.equal(r.saldo, r.total)
})
test('lectura de importes', () => {
  assert.equal(aCentavos('$1,500.50'), 150050)
  assert.equal(aCentavos('1.15'), 115)
  for (const malo of ['', '-5', '1,50', 'abc', '1.234']) assert.equal(aCentavos(malo), null)
})
test('desayuno distinto por noche, multiplicado por personas', () => {
  const r = calcularFolio(folio({ paquete: true, desayuno: 38000, personas: 2, desayunos: { 1: 44900 } }), AJUSTES)
  assert.deepEqual(r.filas.map((x) => x.netos.desayuno), [76000, 89800, 76000])
  assert.deepEqual(nums(r.filas[1]), [189800, 30368, 3796, 223964])
})
test('aviso de desayuno fuera del rango habitual, límites incluidos', () => {
  assert.deepEqual([37999, 38000, 44900, 44901].map((m) => desayunoFuera(m, false, AJUSTES)), [true, false, false, true])
  assert.equal(desayunoFuera(44840, true, AJUSTES), false)
})
