# Auditor nocturno

Calculadora de tarifas y folios para auditoría nocturna de hotel.

**Abrir la app:** https://opacpower22.github.io/Calculador-de-tarifas/

Desde Chrome o Edge se puede instalar con el icono de la barra de direcciones y usar sin conexión. Descargar solo `index.html` sirve para la calculadora; para llevar folios usa la versión web, porque como archivo local el navegador puede no mostrar los datos guardados al recargar.

- **Calculadora:** por cada habitación se indica si tiene más de una tarifa (con las noches de cada una) y si incluye desayuno. Muestra el monto por habitación, por noche y de toda la reserva.
- **Tarifas:** se toman antes de impuestos y se les suma el 18 %. Si ya los incluyen, se puede indicar para separarlos. Las tarifas de una habitación van una tras otra.
- **Desayuno bufet:** se cobra por persona y por noche, siempre antes de impuestos. Avisa, sin bloquear, si sale del rango de 380 a 449.
- **Restaurante:** cada habitación admite consumos con importe antes de impuestos, cantidad y noche. Al crear el folio pasan a sus consumos.
- **Folios:** renta, desayuno, consumos, upgrade y pagos por noche. El saldo no liquidado pasa al día siguiente. Los folios creados con formularios anteriores conservan su cálculo.
- **Ajustes:** tasas, conceptos que pagan ISH y respaldo.

**Total por noche** = (renta antes de impuestos + desayuno antes de impuestos) + esa suma × 0.18 (16 % IVA y 2 % ISH).

Los importes antes de impuestos de un día se suman y después se gravan. Un importe con impuestos incluidos se desglosa para que neto + IVA + ISH dé exactamente lo capturado; el ajuste de un centavo, si lo hay, queda en el ISH.

Los folios se guardan sin cifrar en el navegador de cada equipo; no se envían a ningún servidor. Descarga un respaldo con regularidad y no subas respaldos a este repositorio.

Pruebas: `node --test motor.test.mjs`
