# Rocco Kacew · Portfolio

Cuatro aplicaciones interactivas de análisis de datos y operaciones. Cada una incluye datos ficticios editables, validación y descarga de resultados en CSV. Se ejecutan localmente en el navegador con JavaScript, HTML y CSS.

## Probar las aplicaciones

Descargá el repositorio como ZIP, descomprimilo y abrí **index.html** en un navegador moderno. También podés ejecutar `python -m http.server 8000 --bind 127.0.0.1` en la carpeta y abrir <http://localhost:8000>. No se necesitan claves ni servicios externos.

| Aplicación | Caso | Resultado del ejemplo |
| --- | --- | --- |
| Reposición | Comercio mayorista simulado | Pedido de 86 unidades entre cuatro productos, según ventas, plazo y reserva. |
| Bicicletas | Adaptación de un ejercicio de movilidad urbana | Seis viajes. Palermo registra un saldo de −3 bicicletas y Recoleta de +3. |
| Cobranzas | Estudio de diseño simulado | ARS 118.500 vencidos. El cálculo descuenta pagos parciales y excluye facturas al día. |
| Redes | Adaptación de un ejercicio de enrutamiento | A → C → B → D suma 7 ms. Al quitar C → B, el mínimo pasa a 12 ms. |

Las adaptaciones académicas son versiones nuevas para la web, inspiradas en temas de la UTDT. Los casos comerciales son ejercicios de portfolio. El código se desarrolló con asistencia de IA.

## Datos de entrada

Pegá de 1 a 5.000 filas debajo de la cabecera del ejemplo. Se utiliza un subconjunto simple de CSV sin campos entrecomillados, comas internas ni saltos de línea dentro de un campo. Usá punto decimal, sin separadores de miles. El límite por valor numérico es 1.000.000. Los datos se descartan al cambiar de aplicación o recargar.

- **Reposición** usa cantidades enteras y ventas de los últimos 30 días. Cada código de producto debe ser único. Se supone una demanda constante.
- **Bicicletas** requiere duraciones positivas. Un saldo negativo indica más salidas que llegadas. La media se calcula sobre las salidas.
- **Cobranzas** requiere facturas únicas, montos de hasta dos decimales y días enteros de atraso. Cero días significa al día.
- **Redes** usa enlaces dirigidos con latencias enteras no negativas. El algoritmo de Dijkstra admite nodos desconectados y enlaces de costo cero.

## Código y verificación

- [Cálculos y validaciones](analysis.js)
- [Interfaz y exportación](ui.js)
- [Pruebas de cálculo](analysis.test.js)
- [Pruebas de interfaz con DOM simulado](interface.test.js)

Con Node.js 20 o posterior, ejecutá `node --test analysis.test.js interface.test.js`. Para pruebas adicionales en navegador con Python y Playwright, ejecutá `python -m pip install playwright`, `python -m playwright install chromium` y `python browser.py`.
