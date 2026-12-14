---
tipo: changelog
estado: activo
---
# CHANGELOG — yupay

## [Unreleased]

- **Las rendiciones, con su composición propia** (2026-12-13, el lenguaje del Inicio de Qillqa). En la lista, «Por rendir»
  va en tinta con lo recibido, lo rendido y lo vencido en barras, y abiertas, vencidas, por corregir y observadas en
  teselas; cada rendición es una ficha con su avance. Dentro de una rendición, las cifras son teselas («Por revisar»,
  en ámbar cuando hay algo) y el estado se lee en un punto con su nombre.

- **Las cifras de la rendición filtran y los topes se ven en una barra** (2026-12-13). En Comprobantes, una fila de
  cifras (recibido, rendido, saldo, en cuántos comprobantes, por revisar) cuenta hasta su valor; tocar «por revisar», un
  rubro o el título de un día deja solo esas filas, con el filtro puesto a la vista (se quita de un toque) y su suma al
  céntimo. Cada tope que el servidor ya calcula (viático por día y total, declaración jurada por día y su porcentaje)
  lleva una barra fina en tinta que solo toma color al pasarse (`Topes.tsx`, `CifrasRendicion.tsx`; el cálculo, en
  `modelo.ts`, con sus pruebas). Las filas responden al cursor, el importe va a la derecha con cifras tabulares y lo
  observado se lee sin abrir. La lista de rendiciones gana una línea de contexto bajo el título y el avance de lo
  rendido frente a lo recibido en cada tarjeta. Solo pantalla: la liquidación en Excel y los anexos no cambian.

- **El PDF del comprobante recién elegido, con una sola barra** (2026-12-11, Edison). Antes de guardarlo se ve con el
  visor del anfitrión (pieza `visor.Incrustado`: buscar, hoja, zoom, girar), igual que el ya guardado, y no con el lector
  del navegador, que en Firefox y Zen añadía su propia barra. Sin anfitrión, lo de antes (`FormComprobante`).
- **Las listas se abren al lado y se arrastran entre paneles** (2026-12-11, Edison: «revise los demás módulos»). Los accesos de la rendición a su informe y a su memorando
  declaran su destino con `data-ruta`: en la vista dividida de Qillqa se arrastran a otro panel y, con los paneles
  enlazados, se abren en el de al lado (el mecanismo, en `qillqa/frontend/src/entrePaneles.ts`).
- **De dónde sale cada parámetro, en APA 7** (2026-11-16, Edison: «las fuentes deben ser estrictamente en sistema APA, en
  todo el sistema Qillqa y sus brazos»; qillqa/docs/decisiones.md §Toda fuente, en APA 7): en la pantalla de la rendición y
  en Parámetros del despacho, las normas se citan en el texto («según el artículo 1 del Decreto Supremo N.° 007-2013-EF
  (2013)») y debajo van sus referencias: el decreto supremo como norma peruana (`tiqsi.apa.referencia_norma`, la forma de
  Yachay) y la directiva y el acuerdo de la Mesa como obras del Congreso (`referencia_pagina`), con los datos de su ficha
  en Calibre. La fuente que escribe el despacho al cambiar un valor lleva un ejemplo APA y un aviso que no bloquea. La nota
  del Excel de la liquidación (`fuente`) queda como estaba.

- **Rendiciones sin letras ocultas** (2026-11-16, Edison: «revisa en todo Qillqa las letras ocultas y alineaciones»): el título de la rendición y el comisionado pasan a una segunda línea en vez de cortarse.

- **Diseño medido** (2026-11-14, qillqa/docs/plataforma/rediseno-macos.md §Todas las disciplinas): medidas la lista, el
  resumen, los parámetros, los cinco pasos y los diálogos a 1280 y 375 px. Lo pendiente del avance en `textoSecundario`
  (`apagado` es para la línea; daba 2,78:1); el día y el concepto del comprobante en el selector segmentado del tema (la
  pastilla elegida, rellena en negro, competía con «Guardar y siguiente»), con el verde de «ya registrado ese día»; la
  cifra de la calculadora en 24 px; sin rayas como inciso («N.º: asunto», «(en letras)», paréntesis en la ayuda).
- **Celular, fase 2** (2026-11-13): «Ver en grande» abre el comprobante en un visor de pantalla completa dentro de la aplicación (antes, otra pestaña); las pestañas por miembro reemplazan la entrada del historial; «Comparar con la comisión» en tarjetas por concepto bajo 900 px; botones de Movilidad con su alto mínimo.
### 2026-11-12 · Escala de diseño de Qillqa

- Tamaños y pesos escritos a mano llevados a la escala de `qillqa/frontend/src/diseno.ts` (letra 11 a 24 px; pesos
  400, 600 y 700; el 500 pasa a 400); colores fijos y controles de menos de 24 px corregidos donde la medición los
  encontró (qillqa/docs/plataforma/rediseno-macos.md §Tercera fase).

### Cambiado

- **Sin «Cerrar» abajo donde está la X** (2026-11-12, Edison: «quita el botón Cerrar de abajo donde ya está la X»): las ventanas con título ya no repiten el cierre abajo; la X de la barra de arriba (Tiqsi web, `ventanaZen`) hace lo mismo. Donde el botón decía «Cerrar» o «Cancelar» según el caso, queda solo «Cancelar».

### Añadido

- **La movilidad con ayuda de la IA** (2026-11-10; Edison: «un prompt que convierta las agendas de la semana en tramos con
  montos aproximados… hacerlo una y otra vez, completar solo lo que falta o actualizar lo hecho a mano»): en Movilidad,
  «Con ayuda de la IA» copia el prompt 28 (`movilidad-rendicion`) con las actividades, el tope y los tramos registrados
  (`POST /api/rendiciones/{id}/movilidad/contexto-ia`); la respuesta pegada se ve por día (`…/movilidad/pegar`) y se pone
  en los días elegidos (`…/movilidad/aplicar-pegado`, un lote con «Deshacer»). Cada día pegado guarda su firma
  (`dias_prompt`): sigue siendo «del prompt» hasta que alguien lo cambie; lo escrito a mano no se toca sin marcarlo. Un día
  que pasa el tope baja proporcionalmente (`rendicion.recortar_al_tope`). Comprobantes copia el prompt 19 con las fechas
  y los comprobantes ya registrados (`…/comprobantes/contexto-ia`).
- **Las rutas aparecen tenga o no dirección la actividad** (2026-11-10): cada actividad da su tramo con un nombre corto de
  su lugar, como los escribe el equipo («PAE Ayacucho», «FENTASE Ayacucho», «Jesús Nazareno»; `rendicion.lugar_corto`), y
  no con la dirección completa de la agenda.
- **El aviso del tope al escribir un tramo** (2026-11-10): con el monto escrito, el día suma más que el tope de la
  declaración jurada; el formulario lo dice, con el máximo que cabe y «Poner S/ …».
- **La movilidad sigue a las actividades** (2026-11-09; Edison: «que puedan poner el lugar o la dirección en la rendición y se
  actualice en la agenda, y al revés… si cancelo una reunión en la agenda, la ruta debe actualizarse sola»): los días que
  nadie trabajó (tramos propuestos y sin monto) se rearman solos al abrir la rendición con el lugar, la hora y el estado
  vigentes de las actividades (`rendicion.tramos_al_dia`); quitar o corregir a mano un tramo marca su día (`dias_a_mano`
  de la comisión) y «Proponer» lo devuelve a la regla. En un día con montos, el tramo a una actividad que salió de la
  semana se avisa (`tramos_huerfanos`). La rendición pide el «Lugar o dirección» de las actividades que no lo tienen.
- **Las actividades de la semana en la rendición** (2026-11-09): el paso Movilidad las lista por día (`ListaCatalogo`), con
  lo que quedó fuera y su motivo y el aviso de las confirmadas que ya pasaron sin marcarse como realizadas. Vienen de la
  Semana, que las toma de la Agenda; corregir su nombre, horas o lugar (`PUT /api/rendiciones/{id}/actividades/{codigo}`)
  lo escribe en la Agenda y se ve en los tres módulos. `GET /api/rendiciones/{id}` suma `agenda_semana`.
- El marco se configura desde LaTeX Studio (2026-11-08): `yupay/marco/latex/latex-studio.yml` expone los datos de los Anexos 3 y 4 (comisionado, comisión, pagos, directiva, titular, PDF) y la composición; sin cambios en las clases.
- «Raphi ▸» junto al archivo de un comprobante: a PDF, comprimir, leer RUC, fecha y total; «Usar en este comprobante» (Raphi R6, 2026-10-27).
- **Yupay nace** (2026-10-22, fase 10.3 de Qillqa): Rendición de cuentas sale de Qillqa (commit `e4cf667`) con su backend
  (`yupay/`: API, cálculo, comisión, Excel, LaTeX, base propia, contrato «rendiciones.v1» y arranque solo), su marco
  LaTeX con sus fuentes (`yupay/marco/`), sus pruebas, su paquete web `@qillqa/yupay` con las pruebas de su lógica, su
  página sola y la receta de su demo (`demo/`, sobre `tiqsi.demo`); su prueba de fronteras exige que no importe nada de
  Qillqa.
