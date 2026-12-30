// Ejecutar: node --test motor.test.mjs
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const codigo = html.match(/<script id="motor">([\s\S]*?)<\/script>/)[1]
const { aCentavos, desglosar, calcularFolio, desayunoFuera, totalHab, AJUSTES } = new Function(`${codigo}; return { aCentavos, desglosar, calcularFolio, desayunoFuera, totalHab, AJUSTES }`)()
const hab = (monto, incluye) => ({ concepto: 'habitacion', monto, incluye })
const nums = ({ neto, vat, isr, total }) => [neto, vat, isr, total]
const folio = (d) => ({ llegada: '2026-12-30', noches: 3, tarifa: 100000, incluye: false, paquete: false, desayuno: 0, personas: 1, tarifas: {}, movs: [], ...d })

test('tarifa con impuestos incluidos', () => {
  assert.deepEqual(nums(desglosar([hab(118000, true)], AJUSTES)), [100000, 16000, 2000, 118000])
})
test('neto + IVA + ISH reproduce siempre la tarifa capturada', () => {
  for (let c = 0; c < 400000; c++) {
    const r = desglosar([hab(c, true)], AJUSTES)
    assert.equal(r.neto + r.vat + r.isr, c)
    assert.ok(Math.abs(r.isr - r.neto * 0.02) <= 1.5 && r.isr >= 0, `ISH de ${c}`)
  }
})
test('paquete: suma habitación y desayuno antes de gravar', () => {
  const r = desglosar([hab(100000, false), { concepto: 'desayuno', monto: 50000, incluye: false }], AJUSTES)
  assert.deepEqual(nums(r), [150000, 24000, 3000, 177000])
})
test('concepto sin ISH paga solo IVA', () => {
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
  assert.deepEqual([37999, 38000, 44900, 44901].map((m) => desayunoFuera(m)), [true, false, false, true])
})
test('fórmula: (renta + desayuno) x 1.18, al centavo', () => {
  for (let renta = 1; renta <= 600000; renta += 7) {
    const des = 38000 + (renta % 6901)
    const f = calcularFolio(folio({ noches: 1, tarifa: renta, paquete: true, desayuno: des }), AJUSTES)
    const base = renta + des, impuestos = Math.round((base * 18) / 100)
    assert.equal(f.neto, base)
    assert.equal(f.vat + f.isr, impuestos)
    assert.equal(f.total, base + impuestos)
    assert.ok(Math.abs(f.isr - base * 0.02) <= 1)
  }
})
test('el desayuno lleva IVA e ISH aunque un ajuste antiguo lo excluya', () => {
  const aj = { ...AJUSTES, conIsr: { ...AJUSTES.conIsr, desayuno: false } }
  const r = calcularFolio(folio({ noches: 1, paquete: true, desayuno: 38000, desIncluye: true }), aj)
  assert.deepEqual(nums(r), [138000, 22080, 2760, 162840])
})
const dos = (d) => folio({ dos: true, tarifa2: 150000, incluye2: false, suma: false, desde: 2, hasta: null, ...d })
test('segunda tarifa: sustituye a la primera en su rango de noches', () => {
  assert.deepEqual(calcularFolio(dos(), AJUSTES).filas.map((x) => x.total), [118000, 177000, 177000])
  assert.deepEqual(calcularFolio(dos({ hasta: 2 }), AJUSTES).filas.map((x) => x.total), [118000, 177000, 118000])
  assert.deepEqual(calcularFolio(dos({ dos: false }), AJUSTES).filas.map((x) => x.total), [118000, 118000, 118000])
})
test('segunda tarifa: se suma antes de impuestos, con un solo desayuno y saldo acumulado', () => {
  const r = calcularFolio(dos({ suma: true, desde: 1, paquete: true, desayuno: 38000 }), AJUSTES)
  assert.deepEqual(nums(r.filas[0]), [288000, 46080, 5760, 339840])
  assert.deepEqual(r.filas.map((x) => x.saldo), [339840, 679680, 1019520])
})
test('segunda tarifa con impuestos incluidos y cambio a mano de una noche', () => {
  const r = calcularFolio(dos({ tarifa2: 236000, incluye2: true, tarifas: { 2: 118000 } }), AJUSTES)
  assert.deepEqual(r.filas.map((x) => [x.neto, x.total]), [[100000, 118000], [200000, 236000], [100000, 118000]])
})
test('varias habitaciones: multiplica la renta pero no el desayuno', () => {
  const m = { noches: 1, multi: true, cuartos: 3, cuartos2: 1, porHab: true, paquete: true, desayuno: 38000, personas: 2 }
  assert.deepEqual(nums(calcularFolio(folio(m), AJUSTES).filas[0]), [376000, 60160, 7520, 443680])
  assert.equal(calcularFolio(folio({ ...m, porHab: false }), AJUSTES).neto, 176000)
  assert.equal(calcularFolio(folio({ ...m, multi: false }), AJUSTES).neto, 176000)
  assert.equal(calcularFolio(folio({ ...m, paquete: false, tarifa: 200000, incluye: true }), AJUSTES).total, 600000)
})
test('varias habitaciones con dos tarifas', () => {
  const m = { multi: true, cuartos: 2, cuartos2: 1, porHab: true }
  assert.deepEqual(calcularFolio(dos({ ...m, suma: true, desde: 1 }), AJUSTES).filas.map((x) => x.neto), [350000, 350000, 350000])
  assert.deepEqual(calcularFolio(dos({ ...m, tarifas: { 0: 120000 } }), AJUSTES).filas.map((x) => x.neto), [240000, 300000, 300000])
})
test('habitaciones con tarifa propia y desayuno opcional', () => {
  const extras = [
    { hab: '205', tarifa: 150000, incluye: false, paquete: true, desayuno: 44900, personas: 2 },
    { hab: '206', tarifa: 236000, incluye: true, paquete: false, desayuno: 38000, personas: 3 },
  ]
  const f = { noches: 2, multi: true, cuartos: 1, cuartos2: 1, porHab: true, paquete: true, desayuno: 38000, extras }
  const r = calcularFolio(folio(f), AJUSTES)
  // (1000 + 380) + (1500 + 2 x 449) antes de impuestos, x 1.18, más 2360 ya con impuestos.
  assert.deepEqual(r.filas.map((x) => x.total), [681804, 681804])
  assert.equal(r.filas[0].netos.desayuno, 127800)
  assert.equal(r.filas[0].netos.habitacion, 450000)
  assert.equal(r.saldo, 1363608)
  assert.equal(calcularFolio(folio({ ...f, multi: false }), AJUSTES).filas[0].total, 162840)
})

// Reserva por habitaciones
const cuarto = (tarifas, d = {}) => ({ hab: '', tarifas: tarifas.map(([monto, noches]) => ({ monto, noches })), des: false, desMonto: 0, personas: 1, desNoche: {}, ...d })
const reserva = (habs, d = {}) => ({ habs, incluye: false, noches: Math.max(...habs.map((h) => h.tarifas.reduce((s, x) => s + x.noches, 0))), llegada: '2026-12-30', movs: [], ...d })
test('por habitación: varias tarifas, una tras otra, y desayuno cada noche', () => {
  const h = cuarto([[100000, 2], [150000, 1], [200000, 1]], { des: true, desMonto: 38000, personas: 2 })
  const r = calcularFolio(reserva([h]), AJUSTES)
  // Cada noche: (renta + 2 x 380) x 1.18
  assert.deepEqual(r.filas.map((x) => x.total), [207680, 207680, 266680, 325680])
  assert.equal(totalHab(h, false, AJUSTES).total, r.total)
})
test('por habitación: varias habitaciones con noches distintas y saldo acumulado', () => {
  const habs = [cuarto([[100000, 1]], { des: true, desMonto: 38000 }), cuarto([[150000, 2]])]
  const r = calcularFolio(reserva(habs, { movs: [{ dia: 0, tipo: 'enxebre', monto: 10000, incluye: false }, { dia: 0, tipo: 'pago', monto: 351640 }] }), AJUSTES)
  assert.deepEqual(r.filas.map((x) => [x.total, x.saldo]), [[351640, 0], [177000, 177000]])
})
test('por habitación: tarifa con impuestos y desayuno distinto una noche', () => {
  const h = cuarto([[200000, 2]], { des: true, desMonto: 38000, desNoche: { 1: 44900 } })
  assert.deepEqual(calcularFolio(reserva([h], { incluye: true }), AJUSTES).filas.map((x) => x.total), [244840, 252982])
})
test('por habitación: la suma de habitaciones es siempre el total de la reserva', () => {
  for (let i = 0; i < 3000; i++) {
    const habs = [1, 2, 3].map((k) => cuarto([[(i * 7919 * k) % 500000, 1 + (i % 3)], [(i * 104729 * k) % 500000, k]], { des: (i + k) % 2 === 0, desMonto: 38000 + ((i * k) % 6901), personas: k }))
    for (const incluye of [true, false]) assert.equal(habs.reduce((s, h) => s + totalHab(h, incluye, AJUSTES).total, 0), calcularFolio(reserva(habs, { incluye }), AJUSTES).total)
  }
})
test('por habitación: consumos de restaurante por cantidad, y la suma cuadra con el total', () => {
  const con = cuarto([[100000, 2]], { des: true, desMonto: 38000, consumos: [{ monto: 35000, cant: 2, noche: 1 }] })
  // 2 x (1000 + 380) + 2 x 350 = 3460 antes de impuestos, x 1.18
  assert.deepEqual(nums(totalHab(con, false, AJUSTES)), [346000, 55360, 6920, 408280])
  for (let i = 1; i < 2000; i++) {
    const habs = [1, 2].map((k) => cuarto([[i * 97, 2]], { consumos: [{ monto: i * 31 * k, cant: k, noche: 1 }, { monto: i * 13, cant: 1, noche: 2 }] }))
    const movs = habs.flatMap((h) => h.consumos.map((c) => ({ dia: c.noche - 1, tipo: 'enxebre', monto: c.monto * c.cant, incluye: false })))
    assert.equal(habs.reduce((s, h) => s + totalHab(h, false, AJUSTES).total, 0), calcularFolio(reserva(habs, { movs }), AJUSTES).total)
  }
})
test('por habitación y noche: impuestos = (renta + desayuno) x 0.18', () => {
  for (let renta = 1; renta <= 600000; renta += 11) {
    const des = 38000 + (renta % 6901), base = renta + des
    const r = totalHab(cuarto([[renta, 1]], { des: true, desMonto: des }), false, AJUSTES)
    assert.deepEqual([r.neto, r.vat + r.isr, r.total], [base, Math.round((base * 18) / 100), base + Math.round((base * 18) / 100)])
  }
})
