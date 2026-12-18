[![Rocco Kacew · Simuladores de decisiones](cover.svg)](https://roccokacew.github.io/portfolio_RK/)

**[Abrir el portfolio interactivo ↗](https://roccokacew.github.io/portfolio_RK/)**  ·  [LinkedIn](https://www.linkedin.com/in/rocco-kacew-65bb28274/)

Cuatro aplicaciones para decidir cómo distribuir recursos cuando cambian las condiciones. Cada una incluye un escenario de referencia, controles en tiempo real y un informe descargable. Los ejemplos usan datos simulados y se pueden reemplazar por archivos propios.

## Probá una decisión

| Aplicación | Qué podés probar | Qué mirar |
| :--- | :--- | :--- |
| [**Compras**](https://roccokacew.github.io/portfolio_RK/#stock) | Combiná **Proveedor demorado** con **Caja ajustada**. | Qué productos quedan sin cubrir y cuánto efectivo queda por el tamaño de los bultos. |
| [**Movilidad**](https://roccokacew.github.io/portfolio_RK/#viajes) | Pulsá **Sugerir traslado** y después **Trasladar**. | Mover 8 bicicletas de Centro a Retiro reduce las salidas perdidas de 34 a 26 antes de las 10 h. |
| [**Cobranzas**](https://roccokacew.github.io/portfolio_RK/#cobros) | Registrá un pago parcial y adelantá 30 días el análisis. | Cómo cambia el saldo en riesgo de cada cliente al pasar de un tramo de mora a otro. |
| [**Redes**](https://roccokacew.github.io/portfolio_RK/#rutas) | Cortá **BUE → ROS** en el mapa. Después desconectá **BUE → COR**. | El primer corte lleva la latencia de 52 a 53 ms. El segundo deja un único camino desde Buenos Aires. |

## Cómo se toman las decisiones

**Compras por lote.** La demanda diaria surge de las ventas de los últimos 30 días. El objetivo incluye el plazo del proveedor, la demora simulada, la cobertura adicional y la reserva. La asignación prioriza los productos con menos días de stock y compra únicamente bultos completos. Es una heurística de cobertura que puede dejar presupuesto sin asignar.

**Redistribución de flota.** El motor ordena salidas y llegadas por minuto, con prioridad para las llegadas simultáneas. Si no hay anclaje, la bicicleta queda en espera hasta el cierre. El recomendador simula cada traslado factible de hasta ocho unidades y prioriza recuperar viajes, reducir esperas y mover menos bicicletas. La búsqueda considera un movimiento por vez, hasta 10 estaciones y 600 solicitudes.

**Gestión de cartera.** El cálculo opera en centavos. Cada factura abierta aporta su saldo multiplicado por la tasa de recupero elegida para su tramo. El escenario a futuro supone que los saldos al día vencen hoy. Las tasas son hipótesis editables. La prioridad por cliente surge de sumar la parte sin recupero previsto.

**Continuidad de red.** Dijkstra opera sobre enlaces dirigidos que cumplen la capacidad mínima. Para cada tramo de la ruta principal, el motor simula una falla y recalcula el mejor recorrido. La alternativa más rápida puede compartir tramos con la principal. La tabla identifica los cortes que dejan la red desconectada o exceden la latencia admisible.

## Datos y privacidad

En **Editar datos** podés modificar filas, pegar texto o abrir un CSV. Guardar fija una nueva base. **Volver a la base** revierte las decisiones y **Restaurar ejemplo** recupera el conjunto original. Los cambios permanecen en memoria hasta recargar la pestaña. El navegador procesa los datos localmente.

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
