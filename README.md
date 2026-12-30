# Auditor nocturno

Calculadora de tarifas y folios para auditoría nocturna de hotel.

**Abrir la app:** https://opacpower22.github.io/Calculador-de-tarifas/

Desde Chrome o Edge se puede instalar con el icono de la barra de direcciones y usar sin conexión. Descargar solo `index.html` sirve para la calculadora; para llevar folios usa la versión web, porque como archivo local el navegador puede no mostrar los datos guardados al recargar.

- **Calculadora:** desglosa una tarifa en importe sin impuestos, IVA (16 %) e ISH (2 %), con o sin desayuno bufet.
- **Folios:** renta, desayuno, consumos, upgrade y pagos por noche. El saldo no liquidado pasa al día siguiente.
- **Segunda tarifa:** en las noches que indiques, sustituye a la primera o se suma a ella. Cada tarifa puede capturarse antes o con impuestos.
- **Varias habitaciones:** un folio puede amparar el pago de más de una. Las que comparten la tarifa principal se indican con un número; las que tienen otra tarifa se agregan una por una, con su propio desayuno si aplica. El desayuno se cobra por personas, sin multiplicarse por habitaciones.
- **Desayuno bufet:** el precio por persona se escribe a mano y puede cambiar cada noche. La app avisa, sin bloquear, si sale del rango de 380 a 449 antes de impuestos.
- **Ajustes:** tasas, conceptos que pagan ISH y respaldo.

**Total por noche** = (renta antes de impuestos + desayuno antes de impuestos) + esa suma × 0.18 (16 % IVA y 2 % ISH).

Los importes antes de impuestos de un día se suman y después se gravan. Un importe con impuestos incluidos se desglosa para que neto + IVA + ISH dé exactamente lo capturado; el ajuste de un centavo, si lo hay, queda en el ISH.

Los folios se guardan sin cifrar en el navegador de cada equipo; no se envían a ningún servidor. Descarga un respaldo con regularidad y no subas respaldos a este repositorio.

Pruebas: `node --test motor.test.mjs`
