# Lumbre · El paso de los mamuts

Una aventura cooperativa original para **1 a 4 personas en una misma pantalla**. En el valle ya ha empezado a nevar. Las familias que vienen detrás de vosotros solo podrán cruzar la montaña si encendéis tres hogueras antes de que se cierre el paso.

![El valle al atardecer](assets/valle.webp)

## Jugar

Descarga el repositorio, descomprímelo y abre [index.html](index.html) con un navegador moderno. Conserva los archivos y la carpeta de recursos en sus posiciones. El juego funciona sin servidor, sin cuentas y sin conexión. El icono del altavoz activa el sonido.

El primer viaje empieza en **Travesía**, con ocho días. El menú permite empezar de nuevo en Sendero (nueve días, más reservas) o Ventisca (siete días, más frío y peligro). El código del valle y la dificultad permiten repetir las condiciones iniciales. Con las mismas decisiones volveréis a encontrar los mismos sucesos.

### Una jornada

1. **Repartid el clan.** Cada persona dirige uno o más de los cuatro miembros. Tocad un retrato y luego un territorio. También podéis arrastrar con el ratón. Después de cada asignación se selecciona el siguiente miembro libre. Para cambiar el plan, tocad una ficha sobre una carta para retirarla.
2. **Revisad la expedición.** Las cantidades de las cartas incorporan los talentos de las personas asignadas. Aira aporta una unidad extra de comida donde la haya, Boro una de leña y Ena una de sílex. Las garras indican el daño de ir a solas. Una pareja o Kian lo eliminan. La pareja comparte el botín de una sola carta. Los lugares sin visitar permanecen y acumulan una unidad adicional de su primer recurso al día, hasta dos.
3. **Explorad.** Cuando las cuatro personas tengan un destino, revisad el saldo previsto y pulsad **Explorar**. Las cuatro acciones se resuelven a la vez. A continuación hay que decidir en común cómo responder a un encuentro. Algunas decisiones tendrán consecuencias días después.
4. **Sobrevivid a la noche.** El consumo anunciado se resta automáticamente tras el encuentro. Cada unidad de comida o leña que falte cuesta un punto de salud. La salud máxima del clan es cinco. Si llega a cero, se pierde la partida.
5. **Elegid una acción en el campamento.** Podéis descansar para recuperar un punto de salud, fabricar una mejora permanente o encender la siguiente hoguera. Solo se puede encender una por noche. Si quedan menos noches que señales pendientes, la travesía termina.

| Hoguera | Leña | Sílex |
| --- | ---: | ---: |
| El vado | 4 | 4 |
| La garganta | 9 | 8 |
| La cumbre | 11 | 10 |

**Primera expedición sugerida.** Mandad a Aira al valle, a Boro al pinar y a Ena con Kian a las agujas. En Travesía volverán sin heridas y habrá materiales para encender la primera señal. El río acumulará comida para la siguiente jornada.

### Controles y progreso

- Pulsa las tres llamas para consultar objetivos y costes. Las reservas y el tiempo del día muestran también el pronóstico de mañana.
- Usa las teclas **1 a 4** para elegir miembro y **A, S, D, F** para asignar el territorio por orden de lectura. **?** abre la guía, **Esc** abre el menú o cierra la ventana actual. También funcionan Tab e Intro.
- El diario del menú recoge las jornadas completadas. El guardado automático usa el almacenamiento local del navegador cuando está disponible. Conserva la última partida en ese navegador y origen. Si se usa navegación privada, se mueve el archivo o se cambia de dispositivo, el guardado puede dejar de estar disponible.
- El cooperativo es presencial. Las personas comparten las decisiones y las reservas. No hay salas en línea.

## Desarrollo

HTML, CSS y JavaScript sin dependencias de ejecución. Las direcciones son relativas y admiten un subdirectorio como `/paleo/`. No se necesita un proceso de compilación para jugar.

| Archivo | Función |
| --- | --- |
| [engine.js](engine.js) | Reglas, generador por semilla, encuentros, validación y reconstrucción del guardado |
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

El segundo comando crea **dist/Lumbre.html** para compartir una copia jugable en un único archivo. La batería de pruebas del motor incluye 900 travesías simuladas y verifica la restauración de las decisiones.

La prueba opcional de navegador requiere Playwright con Chromium y el HTML autónomo ya generado. Se puede indicar una ruta local al ejecutable de Chromium con la variable `CHROMIUM_PATH`.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
```

La prueba recorre una partida completa en escritorio y otra con emulación táctil. Incluye asignación, encuentros, fabricación, recargas, victoria y consulta del diario.

## Recursos

Las ilustraciones se han generado para este juego. Los iconos, las reglas, las historias y la música son propios del proyecto. Los tipos de letra se distribuyen localmente bajo las licencias [Lora](assets/OFL-Lora.txt) y [DM Sans](assets/OFL-DM-Sans.txt).
