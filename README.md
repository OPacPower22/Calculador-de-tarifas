# Auditor nocturno

Calculadora de tarifas y folios para auditoría nocturna de hotel.

**Abrir la app:** https://opacpower22.github.io/Calculador-de-tarifas/

Desde Chrome o Edge se puede instalar con el icono de la barra de direcciones y usar sin conexión. También funciona descargando solo `index.html`.

- **Calculadora:** desglosa una tarifa en importe sin impuestos, VAT (16 %) e ISR (2 %), con o sin desayuno bufet.
- **Folios:** renta, desayuno, consumos, upgrade y pagos por noche. El saldo no liquidado pasa al día siguiente.
- **Desayuno bufet:** el precio por persona se escribe a mano y puede cambiar cada noche. La app avisa, sin bloquear, si sale del rango de 380 a 449 antes de impuestos.
- **Ajustes:** tasas, conceptos que pagan ISR y respaldo.

Los importes antes de impuestos de un día se suman y después se gravan. Un importe con impuestos incluidos se desglosa para que neto + VAT + ISR dé exactamente lo capturado; el ajuste de un centavo, si lo hay, queda en el ISR.

Los folios se guardan sin cifrar en el navegador de cada equipo; no se envían a ningún servidor. Descarga un respaldo con regularidad y no subas respaldos a este repositorio.

Pruebas: `node --test motor.test.mjs`
