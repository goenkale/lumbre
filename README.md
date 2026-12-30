# Lumbre

Dos aventuras cooperativas originales para **1 a 4 personas en una misma pantalla**. Dirigid a cuatro exploradores durante la Edad del Hielo. Cada día tendréis que elegir entre viajar juntos para evitar heridas o separaros para traer más provisiones.

![Campamento en el fiordo bajo la aurora](assets/aurora.webp)

## Jugar

- [**El paso de los mamuts**](https://goenkale.github.io/lumbre/?aventura=valle) · Encended tres hogueras para guiar al clan antes de que la nieve cierre el paso.
- [**Bajo la aurora**](https://goenkale.github.io/lumbre/?aventura=aurora) · Seguid las huellas en la costa para rescatar a tres familias antes de que se hiele el fiordo.

El botón **Aventuras** cambia de mapa sin borrar la partida anterior. El altavoz activa la música de cada aventura y los efectos del juego.

Para jugar sin conexión, descarga el repositorio, descomprímelo y abre [index.html](index.html) con un navegador moderno. Conserva los archivos y la carpeta de recursos en sus posiciones.

El primer viaje empieza en **Travesía**, con ocho días. El menú permite empezar de nuevo en Sendero (nueve días, más reservas) o Ventisca (siete días, más frío y peligro). Usad la misma aventura, código y dificultad para repetir las condiciones iniciales. Con las mismas decisiones volveréis a encontrar los mismos sucesos.

### Una jornada

1. **Repartid el clan.** Cada persona dirige uno o más de los cuatro miembros. Tocad un retrato y luego un territorio. También podéis arrastrar con el ratón. Después de cada asignación se selecciona el siguiente miembro libre. Para cambiar el plan, tocad una ficha sobre una carta para retirarla.
2. **Revisad la expedición.** Las cantidades de las cartas incorporan los talentos de las personas asignadas. Aira aporta una unidad extra de comida donde la haya, Boro una de leña y Ena una de sílex. Las garras indican el daño de ir a solas. Una pareja o Kian lo eliminan. La pareja comparte el botín de una sola carta. Los lugares sin visitar permanecen y acumulan una unidad adicional de su primer recurso al día, hasta dos.
3. **Explorad.** Cuando las cuatro personas tengan un destino, revisad el saldo previsto y pulsad **Explorar**. Las cuatro acciones se resuelven a la vez. A continuación hay que decidir en común cómo responder a un encuentro. Algunas decisiones tendrán consecuencias días después.
4. **Sobrevivid a la noche.** El consumo anunciado se resta automáticamente tras el encuentro. Cada unidad de comida o leña que falte cuesta un punto de salud. La salud máxima del clan es cinco. Si llega a cero, se pierde la partida.
5. **Elegid una acción en el campamento.** Podéis descansar para recuperar un punto de salud, fabricar una mejora permanente o completar el siguiente objetivo. Si ya no quedan días para terminar los tres objetivos, la travesía termina.

### El paso de los mamuts

![El valle al atardecer](assets/valle.webp)

| Hoguera | Leña | Sílex |
| --- | ---: | ---: |
| El vado | 4 | 4 |
| La garganta | 9 | 8 |
| La cumbre | 11 | 10 |

**Primera expedición sugerida.** Mandad a Aira al valle, a Boro al pinar y a Ena con Kian a las agujas. En Travesía volverán sin heridas y habrá materiales para encender la primera señal. El río acumulará comida para la siguiente jornada.

### Bajo la aurora

Cada día hay hasta dos territorios marcados. Una visita da una huella aunque vayan dos personas juntas. Las huellas se conservan hasta el rescate. Cuando tengáis todas las de una familia, reunid los materiales y dedicad una noche a traerla al refugio. Desde la noche siguiente necesitaréis una ración adicional por cada familia rescatada.

| Familia | Huellas | Comida | Leña | Sílex | Oficio que podéis elegir |
| --- | ---: | ---: | ---: | ---: | --- |
| Los del cabo | 2 | 0 | 4 | 3 | Nasas o trineos |
| Los del glaciar | 3 | 2 | 9 | 7 | Bálsamo o talla a presión |
| Los del islote | 4 | 4 | 12 | 10 | Fin de la aventura |

Las **nasas** dan dos unidades más de comida cuando la expedición consigue comida. Los **trineos** traen una unidad de leña por territorio sin visitar. El **bálsamo** evita hasta dos heridas por expedición y la **talla a presión** da dos unidades más de sílex cuando se recoge sílex.

**Primer rescate sugerido en Travesía.** Enviad a Aira y Ena a la lengua de hielo, a Boro a los abetos blancos y a Kian al canto de ballenas. Volveréis con las dos huellas, sin heridas y con suficiente material para rescatar a los del cabo. Os queda decidir qué hacer con el cuervo.

### Controles y progreso

- Toca las tres llamas o las tres tiendas para consultar objetivos y costes. Al tocar las reservas o el botín verás la previsión de la noche con el reparto actual. El encuentro aún puede cambiar ese saldo.
- Usa las teclas **1 a 4** para elegir miembro y **A, S, D, F** para asignar el territorio por orden de lectura. La flecha curva o **Ctrl+Z** (**⌘Z** en Mac) deshace el último cambio de la planificación actual, incluso si habías retirado a todo el clan. **?** abre la guía y **Esc** abre el menú o cierra la ventana actual.
- En **Aventuras** encontrarás tu mejor tiempo por dificultad y tres insignias por mapa. Para conseguirlas, gana con al menos un día de margen, fabrica dos mejoras o termina con la salud al máximo. Se pueden reunir en partidas distintas.
- El diario recoge las jornadas completadas. El guardado automático conserva una partida por aventura en el navegador, incluida la del valle de la primera versión. Si se usa navegación privada, se mueve el archivo o se cambia de dispositivo, el guardado puede dejar de estar disponible.
- El cooperativo es presencial. Las personas comparten las decisiones y las reservas. No hay salas en línea.

## Desarrollo

HTML, CSS y JavaScript sin dependencias de ejecución. Las direcciones son relativas y admiten un subdirectorio como `/lumbre/`. No se necesita un proceso de compilación para jugar.

| Archivo | Función |
| --- | --- |
| [engine.js](engine.js) | Reglas, generador por semilla, encuentros, validación y reconstrucción del guardado |
| [north.js](north.js) | Territorios, encuentros, huellas, oficios y rescates del fiordo |
| [game.js](game.js) | Tablero interactivo, accesibilidad, menús y diario |
| [icons.js](icons.js) | Iconos SVG |
| [sound.js](sound.js) | Música y efectos sintetizados con Web Audio |
| [style.css](style.css) | Diseño adaptable, ilustraciones y movimiento reducido |
| [tools/pack.mjs](tools/pack.mjs) | Generación de un HTML autónomo con los recursos integrados |

Con Node.js 18 o posterior, ejecuta desde la raíz del proyecto los comandos que necesites.

```sh
npm test
npm run build
```

El segundo comando crea **dist/Lumbre.html** para compartir una copia jugable en un único archivo. La batería de pruebas del motor incluye 900 partidas simuladas por aventura y verifica la restauración de las decisiones.

La prueba opcional de navegador requiere Playwright con Chromium y el HTML autónomo ya generado. Se puede indicar una ruta local al ejecutable de Chromium con la variable `CHROMIUM_PATH`.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

La prueba completa ambas aventuras en escritorio y repite el recorrido con emulación táctil sobre el HTML autónomo. Incluye asignaciones, deshacer, guardados independientes, encuentros, fabricación, rescates, recargas, victoria, insignias y diario.

## Recursos

Las ilustraciones se han generado para este juego. Los iconos, las reglas, las historias y la música son propios del proyecto. Los tipos de letra se distribuyen localmente bajo las licencias [Lora](assets/OFL-Lora.txt) y [DM Sans](assets/OFL-DM-Sans.txt).
