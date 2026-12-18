[![Rocco Kacew · Software interactivo](cover.svg)](https://roccokacew.github.io/portfolio_RK/)

[**Abrir las 11 aplicaciones ↗**](https://roccokacew.github.io/portfolio_RK/) · [LinkedIn](https://www.linkedin.com/in/rocco-kacew-65bb28274/) · [Pruebas de los nuevos proyectos](studio.test.js)

Diseño y desarrollo herramientas para explorar decisiones, desde fijar un precio hasta redistribuir una flota. También trabajo con gráficos 3D, algoritmos de compresión y juegos de estrategia. Las aplicaciones funcionan en el navegador sin cuenta ni instalación.

## Proyectos destacados

[<img src="living.jpg" width="460" alt="Living modelado y renderizado en el navegador">](https://roccokacew.github.io/portfolio_RK/casa.html)

**[Estudio de interiores ↗](https://roccokacew.github.io/portfolio_RK/casa.html)** · [Editor](casa.js) · [Motor de render](render.js)

El living de esta imagen se generó con el mismo motor que corre en la página. Cambiá de ambiente, mové un mueble, modificá la luz y exportá la escena. El editor usa una cámara en perspectiva y calcula intersecciones de rayos con geometría 3D. Una jerarquía de volúmenes envolventes reduce las pruebas por píxel. El cálculo se reparte entre uno y seis Web Workers con un primer pase rápido y una segunda pasada con sombras suaves y oclusión ambiental. La vista Referencia muestra imágenes de inspiración. El modelo cubre un ambiente fijo por diseño. Los muebles son geométricos y las dimensiones se expresan en metros.

| Aplicación | Interacción recomendada | Implementación |
|---|---|---|
| [**Calculadora de precios**](https://roccokacew.github.io/portfolio_RK/precios.html) | Guardá una cotización, sumá un cupón al descuento y compará la lista necesaria para mantener el margen. | [Tres objetivos, costos fijos, análisis de sensibilidad](precios.js) |
| [**Armador de PC**](https://roccokacew.github.io/portfolio_RK/equipo.html) | Elegí la pieza en la imagen del gabinete y comprobá su modelo en Despiece. Compará dos armados y revisá los conflictos. | [Gabinete interactivo](tower.js) · [Catálogo en ARS, validación y comparación](equipo.js) |
| [**Marea de cobre**](https://roccokacew.github.io/portfolio_RK/marea.html) | Rescatá tripulaciones mientras esquivás disparos. Mejorá alcance, casco o cadencia entre oleadas. | [Simulación naval y colisiones](marea.js) |
| [**Bastión polar**](https://roccokacew.github.io/portfolio_RK/bastion.html) | Elegí entre producir energía y defender cuatro carriles. Reciclá torres para responder a una incursión. | [Defensa táctica, mejoras, daño de área y ralentización](bastion.js) |
| [**Laboratorio A/B**](https://roccokacew.github.io/portfolio_RK/experimento.html) | Cambiá las conversiones de un grupo y calculá el tamaño muestral para una nueva prueba. | [Test de proporciones y potencia](experimento.js) · [Excel](experimento.xlsx) |
| [**Compresor Huffman**](https://roccokacew.github.io/portfolio_RK/codec.html) | Comprimí un archivo, volvé a abrirlo y compará el tamaño con y sin encabezado. | [Formato binario RK01](codec.js) · [Cola de prioridad en C++](huffman.cpp) |

Los dos juegos comparten un [motor de Canvas](arcade.js) con simulación a pasos de 1/60 s, controles táctiles y de teclado, audio opcional y pausa al perder visibilidad.

### Precios y compatibilidad

El catálogo contiene 27 componentes físicos y la opción de prescindir de GPU dedicada. Precios de referencia en ARS consultados el 18 de diciembre de 2026 en [FullH4rd](https://fullh4rd.com.ar/). Cada pieza enlaza al listado usado y admite correcciones locales. Se comprueban socket, generación de RAM, disponibilidad de gráficos y [potencia recomendada para la GPU](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/). Antes de comprar hay que verificar stock, modelo exacto, BIOS, espacio físico, refrigeración y conectores.

## Cuatro simuladores de operaciones

| Aplicación | Qué podés probar | Qué mirar |
| :--- | :--- | :--- |
| [**Compras**](https://roccokacew.github.io/portfolio_RK/#stock) | Combiná **Proveedor demorado** con **Caja ajustada**. | Qué productos quedan sin cubrir y cuánto efectivo queda por el tamaño de los bultos. |
| [**Movilidad**](https://roccokacew.github.io/portfolio_RK/#viajes) | Pulsá **Sugerir traslado** y después **Trasladar**. | Mover 8 bicicletas de Centro a Retiro reduce las salidas perdidas de 34 a 26 antes de las 10 h. |
| [**Cobranzas**](https://roccokacew.github.io/portfolio_RK/#cobros) | Registrá un pago parcial y adelantá 30 días el análisis. | Cómo cambia el saldo en riesgo de cada cliente al pasar de un tramo de mora a otro. |
| [**Redes**](https://roccokacew.github.io/portfolio_RK/#rutas) | Cortá **BUE → ROS** en el mapa. Después desconectá **BUE → COR**. | El primer corte lleva la latencia de 52 a 53 ms. El segundo deja un único camino desde Buenos Aires. |

### Cómo se toman las decisiones

**Compras por lote.** La demanda diaria surge de las ventas de los últimos 30 días. El objetivo incluye el plazo del proveedor, la demora simulada, la cobertura adicional y la reserva. La asignación prioriza los productos con menos días de stock y compra únicamente bultos completos. Es una heurística de cobertura que puede dejar presupuesto sin asignar.

**Redistribución de flota.** El motor ordena salidas y llegadas por minuto, con prioridad para las llegadas simultáneas. Si no hay anclaje, la bicicleta queda en espera hasta el cierre. El recomendador simula cada traslado factible de hasta ocho unidades y prioriza recuperar viajes, reducir esperas y mover menos bicicletas. La búsqueda considera un movimiento por vez, hasta 10 estaciones y 600 solicitudes.

**Gestión de cartera.** El cálculo opera en centavos. Cada factura abierta aporta su saldo multiplicado por la tasa de recupero elegida para su tramo. El escenario a futuro supone que los saldos al día vencen hoy. Las tasas son hipótesis editables. La prioridad por cliente surge de sumar la parte sin recupero previsto.

**Continuidad de red.** Dijkstra opera sobre enlaces dirigidos que cumplen la capacidad mínima. Para cada tramo de la ruta principal, el motor simula una falla y recalcula el mejor recorrido. La alternativa más rápida puede compartir tramos con la principal. La tabla identifica los cortes que dejan la red desconectada o exceden la latencia admisible.

### Datos de los cuatro simuladores

En los cuatro simuladores de operaciones, con **Editar datos** podés modificar filas, pegar texto o abrir un CSV. Guardar fija una nueva base. **Volver a la base** revierte las decisiones y **Restaurar ejemplo** recupera el conjunto original. Los cambios de estos cuatro simuladores permanecen en memoria hasta recargar la pestaña. El navegador procesa los datos localmente.

<details>
<summary>Esquemas de entrada y límites</summary>

Usá los encabezados exactos, coma como separador y punto decimal. Se admiten de 1 a 5000 registros, sin comillas ni comas internas. El CSV exportado es un informe de resultados con columnas distintas a las de entrada.

```csv
producto,stock,ventas_30d,plazo_dias,reserva,precio_ars,unidades_bulto
Caja,44,310,7,30,620,10
```

```csv
origen,destino,minutos,salida_min
Centro,Retiro,18,495
```

```csv
factura,cliente,importe,pagado,dias_mora
F-204,Litoral,358000,85000,45
```

```csv
origen,destino,ms,mbps
BUE,COR,11,500
COR,LIM,45,400
```

La salida se indica en minutos desde medianoche. Se admiten hasta 60 nodos. Para más de 14 nodos o 32 enlaces se utiliza la tabla de control en lugar del diagrama.
</details>

## Ingeniería y pruebas

JavaScript nativo, HTML, CSS y SVG. Abrí [index.html](index.html) localmente o serví la carpeta con `python -m http.server 8000`. La aplicación funciona sin instalar dependencias.

- [Validación y algoritmos](analysis.js) · Lectura de registros, conciliación y caminos mínimos.
- [Motores de simulación](models.js) · Funciones independientes de la interfaz.
- [Escenarios](cases.js) · Datos reproducibles, parámetros y supuestos.
- [Interfaz](ui.js) · Navegación, gráficos, edición y exportación.

Con Node.js 20 o superior, `node --test` verifica los cálculos, las invariantes de los modelos y el montaje de cada vista. La prueba de rutas contrasta el resultado con la enumeración de caminos simples en 80 grafos reproducibles.

Para ejecutar las pruebas de interacción en Chromium a dos anchos de pantalla:

```sh
python -m pip install playwright
python -m playwright install chromium
python browser.py
```

### Reproducibilidad

Las aplicaciones usan ejemplos simulados salvo el catálogo de hardware. Las cotizaciones guardadas, el equipo A, el ambiente guardado y los récords se almacenan en el navegador. No hay un servidor que reciba tus archivos.

- Ejecutá `node --test` para verificar los modelos, los renderizados pequeños, las campañas simuladas y los 1.536 cruces de compatibilidad. Las pruebas de navegador se ejecutan aparte.
- Con Python 3 y openpyxl, `python experimento.py` genera el ejemplo mediante agregaciones SQL en SQLite y reconstruye el CSV y la planilla con fórmulas.
- Con R, knitr y Quarto, `quarto render informe.qmd` genera el análisis a partir de `experimento.csv`. Para analizar otro conjunto usá el CSV de la aplicación con esos tres encabezados.
- Con un compilador C++17, `g++ -std=c++17 -O2 huffman.cpp -o huffman` y `./huffman < experimento.csv` calculan la longitud de la carga en bits. El ejemplo incluido da 187 bits con saltos de línea LF. El archivo .rk agrega 1.036 bytes de metadatos y redondea la carga al próximo byte.
