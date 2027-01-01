# Funcionamiento de la nueva versión

Define qué hace la app y con qué reglas, antes de programarla. El alcance y todas las reglas se aprobaron el 2026-12-31. Los cinco pasos de construcción (sección 12) están terminados.

> Los montos de este documento son inventados. El repositorio es público: no escribir aquí datos financieros reales.

## 1. Objetivo

El usuario configura una vez sus ingresos y sus pagos. A partir de ahí la app le dice **cuánto apartar, para qué y cuánto puede gastar**, con el menor trabajo manual posible.

- Cada persona tiene su cuenta, privada e individual, y define sus propias fechas, montos y categorías.
- El usuario no administra quincenas ni meses. La app calcula los rangos entre ingresos por detrás.
- La app **no ve el banco ni mueve dinero**. "Apartar" significa indicar qué dinero no se debe tocar.

## 2. Conceptos

| Concepto | Significado |
|---|---|
| **Cuenta** | Lugar donde hay dinero: diaria, efectivo, ahorro o tarjeta de crédito |
| **Ingreso fijo** | Dinero que se recibe en fechas conocidas |
| **Pago** | Compromiso con fecha: suscripción, servicio, alquiler, cuota de una deuda |
| **Para vivir** | Dinero que se gasta poco a poco: comida, transporte, gustos |
| **Ahorro** | Dinero que se guarda; sigue siendo del usuario |
| **Periodo** | Días desde un ingreso (o grupo de ingresos, I-05) hasta el siguiente. Lo calcula la app |
| **Apartado** | Dinero reservado para pagos, tarjeta o ahorro pendiente de traspasar |
| **Sobrante** | Lo que queda del periodo actual después de repartir todo |
| **Colchón** | Sobrantes acumulados de periodos anteriores |

En las cuentas diarias y de efectivo siempre se cumple:

`saldo = apartado + para vivir restante + sobrante + colchón`

Si no alcanza para completar lo apartado, la diferencia se muestra como **faltante** (sección 8).

## 3. Cuentas

- **C-01.** El usuario crea las cuentas que quiera, con su saldo inicial. Puede usar una sola.
- **C-02.** Cada ingreso indica a qué cuenta llega y cada pago, de cuál sale.
- **C-03.** Un traspaso entre cuentas propias no es gasto ni ingreso.
- **C-04.** El dinero de las cuentas de ahorro aparece en el total, pero nunca como disponible para gastar. Lo que se debe en tarjetas se muestra aparte y no se resta del total.
- **C-05.** Una cuenta de ahorro puede estar a nombre de otra persona. Aportar a ella cuenta como ahorro, no como gasto.
- **C-06.** Si una cuenta no tendrá suficiente para un pago, la app avisa aunque el total sí alcance.
- **C-07.** Cada usuario usa una sola moneda, que elige en la configuración inicial.

## 4. Ingresos

- **I-01.** Un ingreso fijo tiene nombre, monto, cuenta y frecuencia: semanal, cada 14 días, días fijos del mes (por ejemplo, 15 y 30) o mensual.
- **I-02.** Al llegar su fecha queda **por confirmar**. No cambia el saldo hasta que el usuario toca "Marcar recibido", con el mismo monto u otro, o lo omite. Al confirmarlo después, se registra con su fecha programada. Lo que se anota a mano con el botón "+" no se aprueba: se registra de inmediato.
- **I-03.** Cuenta en su fecha exacta, aunque sea fin de semana o feriado.
- **I-04.** Si el día no existe en el mes, se usa el último día de ese mes.
- **I-05.** Los ingresos cercanos (menos de 7 días entre uno y otro) se agrupan y se reparten juntos. El usuario puede cambiar el grupo. Un pago solo se cubre con los ingresos del grupo que llegan antes de su fecha.

## 5. Pagos

- **P-01.** Un pago tiene nombre, monto, categoría, cuenta, fecha y frecuencia. La frecuencia puede ser mensual o de otro tipo, como anual.
- **P-02.** El monto es **fijo** o **variable**. Si es variable se usa un estimado y se pide el monto real al llegar la fecha; la diferencia se reajusta sola.
- **P-03.** El cobro es **automático** (lo cobra el banco o el servicio) o **manual** (lo paga el usuario). Los dos se registran solo al tocar "Marcar pagado": el automático con su fecha programada y el manual con la fecha en que se marca.
- **P-04.** Un pago que no se confirma queda pendiente (el manual, como vencido) y su dinero sigue apartado hasta que el usuario lo pague o lo omita.
- **P-05.** Omitir un pago no crea un gasto: libera lo apartado y pasa a la siguiente fecha.
- **P-06.** La siguiente fecha se calcula desde la fecha programada, no desde el día en que se pagó.
- **P-07.** Cada fecha de un ingreso o pago se registra una sola vez, aunque se toque dos veces o se abra la app en dos teléfonos.
- **P-08.** Una deuda guarda además cuánto falta. Al terminarse, deja de apartarse y ese dinero se libera en el plan.
- **P-09.** Si se comparte un gasto con otra persona, cada quien registra solo su parte.
- **P-10.** Si un pago es variable, al confirmarlo se pide el monto real.

## 6. Dinero para vivir y ahorro

- **V-01.** Se define un monto mensual por categoría y se divide en partes iguales entre los periodos del mes.
- **V-02.** Anotar cada compra es opcional. Lo que no se anote se da por usado al terminar el periodo.
- **V-03.** En una categoría se puede activar "anoto todas mis compras". En ese caso, lo no gastado pasa al colchón.
- **V-04.** El ahorro se define como un monto mensual y una cuenta de destino. Permanece apartado hasta que se confirma el traspaso.

## 7. Reparto automático

Para cada pago, la app decide de qué ingreso sale:

1. **R-01.** Lo asigna al último ingreso que llega **antes** de su fecha. Un ingreso del mismo día no cuenta.
2. **R-02.** Los pagos que no son mensuales se reparten en partes iguales entre los ingresos que faltan hasta su fecha.
3. **R-03.** Reserva el dinero para vivir de cada periodo.
4. **R-04.** Toma el ahorro del ingreso más holgado. Si no cabe completo, el resto sale de los demás.
5. **R-05.** Si un ingreso queda en negativo, pasa parte de su pago más grande a un ingreso anterior.
6. **R-06.** Si aún no alcanza, aplica la sección 8.

Además:

- **R-07.** Se prefiere no partir pagos: solo se parten si hace falta.
- **R-08.** El usuario puede ajustar el reparto a mano. Su ajuste se respeta en los cálculos siguientes; si deja de ser posible, la app avisa en lugar de cambiarlo en silencio.
- **R-09.** Cualquier cambio en ingresos, pagos o saldos recalcula lo pendiente. Lo ya pagado no se modifica.
- **R-10.** Cada pago muestra de qué ingreso se aparta. Si sale de varios, se ve cuánto pone cada uno.
- **R-11.** Mi plan resume si el mes actual y el siguiente alcanzan: ingresos fijos del mes menos pagos, dinero para vivir y ahorro. Es una guía por mes del calendario y no cambia el reparto. No cuenta el saldo ni los gastos o ingresos extra. De los pagos de R-02 cuenta solo la parte del mes, y lo vencido sin pagar cuenta en el mes actual.

### Ejemplo

Ingresos: 600 el día 15 y 400 el día 30.

| | Ingreso del 15 | Ingreso del 30 |
|---|---:|---:|
| Recibe | 600 | 400 |
| Suscripción, día 5 | | 20 |
| Alquiler, día 10 | | 200 |
| Internet, día 20 | 30 | |
| Deuda, día 30 | 150 | |
| Para vivir: 200 al mes (comida 120, gustos 80) | 100 | 100 |
| Ahorro: 100 al mes | 100 | 0 |
| **Sobrante** | **220** | **80** |

La deuda del día 30 sale del ingreso del 15, porque el del 30 llega el mismo día (R-01). El ahorro sale del ingreso del 15, que es el más holgado (R-04).

## 8. Imprevistos

### Cuando falta dinero

Por un gasto extra, un ingreso menor o un pago más alto de lo estimado, se toma en este orden:

1. **E-01.** Sobrante del periodo.
2. **E-02.** Colchón.
3. **E-03.** Gustos que aún no se gastan.
4. **E-04.** Ahorro que aún no se traspasa.
5. **E-05.** Si todavía falta, la app avisa qué pago está en riesgo y cuánto falta. **Nunca quita pagos esenciales ni deudas por su cuenta.**

- **E-06.** El usuario puede cambiar el orden de recorte entre gustos y ahorro. El orden de E-01 y E-02 es fijo.

En el ejemplo, un gasto extra de 250 el día 22 usaría los 220 de sobrante y, si no hay colchón, 30 de los 40 para gustos.

### Cuando entra dinero extra

1. **E-07.** Cubre los pagos en riesgo.
2. **E-08.** Repone lo recortado de ahorro y gustos.
3. **E-09.** El resto queda libre. La app pregunta si se quiere pasar a ahorro, a una deuda o dejarlo así.

### Colchón

- **E-10.** Al terminar un periodo, el sobrante pasa al colchón. No se envía solo a ahorro.
- **E-11.** El colchón se muestra por separado y solo se usa para imprevistos o por decisión del usuario.

## 9. Tarjetas de crédito

- **T-01.** Una compra con tarjeta cuenta como gasto **el día de la compra** y descuenta de su categoría.
- **T-02.** En ese momento la app aparta el mismo monto para el pago de la tarjeta.
- **T-03.** Pagar la tarjeta salda la deuda y **no** cuenta como otro gasto.
- **T-04.** Quien no quiera anotar compras registra solo el total del estado de cuenta, como un pago variable. Cada tarjeta usa una de las dos formas, para no contar doble.
- **T-05.** El límite sugerido es lo que queda en el plan para esa categoría, no el límite del banco, y no incluye el colchón. Es una guía: pasarse genera un aviso y recalcula, pero no bloquea.
- **T-06.** Una compra a cuotas se registra como deuda aparte (P-08).
- **T-07.** Lo que ya se debía al crear la tarjeta se agrega como pago pendiente.
- **T-08.** Cada tarjeta tiene un día de corte, un último día de pago y la cuenta con la que se paga. Con eso la app separa lo que toca pagar ahora de las compras nuevas.

## 10. Avisos

Los programa el propio teléfono, a las 9 de la mañana y para los siguientes 45 días. Se actualizan cada vez que se usa la app y se activan o desactivan en Perfil.

- **A-01.** El día de un ingreso, para confirmarlo, con lo que toca apartar.
- **A-02.** Un día antes de un pago manual o del vencimiento de una tarjeta.
- **A-03.** El día de un pago automático, para confirmarlo, o de uno variable, para poner el monto real.
- **A-04.** Cuando un pago está en riesgo o una cuenta no tendrá suficiente.

## 11. Pantallas

| Pantalla | Qué muestra y hace |
|---|---|
| **Inicio** (pestaña) | Pagos en riesgo, total en las cuentas, primeros pasos, ingresos y pagos por confirmar y próximos pagos. El resumen del plan aparece solo cuando ya hay algo que apartar |
| **Mi plan** (pestaña) | Accesos a ingresos, pagos, dinero para vivir y ahorro. Si el mes actual y el siguiente alcanzan. Qué se aparta del ingreso actual; los siguientes periodos aparecen plegados, salvo que tengan un pago en riesgo. Crear y ajustar ingresos, pagos, deudas, dinero para vivir y ahorro |
| **Movimientos** (pestaña) | Lo que está por confirmar y los gastos, ingresos y traspasos registrados, agrupados por día, con búsqueda y filtros |
| **Cuentas** (pestaña) | Total, saldos, ahorro y tarjetas con su límite sugerido. Al tocar una cuenta se ven sus movimientos y se puede editar |
| **Botón "+"** (siempre visible) | Registrar gasto, ingreso extra o traspaso |
| **Configuración inicial** | Moneda, cuentas y saldos, ingresos, pagos y qué está ya pagado o apartado |
| **Recibiste dinero** | Traspasos sugeridos, que se confirman con un toque |
| **Reportes** | Resumen por mes y categoría, gastos de los últimos seis meses y comparación con el mes anterior (hasta el mismo día si el mes sigue en curso) |
| **Perfil** | Categorías propias, moneda, avisos y orden de recorte |
| **Acceso** | Registro, inicio de sesión y recuperación de contraseña |

## 12. Orden de construcción

1. Cuentas, ingresos y pagos.
2. Reparto automático y Mi plan.
3. Inicio nuevo y botón "+". **Desde aquí se puede usar a diario.**
4. Tarjetas y avisos.
5. Reportes y diseño visual final.

## 13. Fuera de la primera versión

- Gastos compartidos entre usuarios.
- Escaneo de tickets.
- Exportar datos.
- Conexión con bancos.
