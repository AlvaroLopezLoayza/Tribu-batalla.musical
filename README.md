# TRIBU Batalla Musical

Concurso para el evento **TRIBU: UNO EN CRISTO**. Una laptop controla cuatro equipos, nueve retos y canciones de reserva. La ventana del host reproduce el audio y la segunda ventana muestra el concurso al público.

## Abrir la aplicación

Usa Node.js 22.14 o posterior. Desde la carpeta del proyecto ejecuta:

```sh
npm install
npm run dev
```

Abre la dirección que imprime Vite. La demo incluye las cuatro tribus, nueve melodías instrumentales originales y dos reservas. Pulsa **Iniciar batalla** para ensayar con ellas.

## Preparar el evento

1. Abre **Configuración**. Escribe los nombres del evento y del juego, elige el slogan y personaliza los cuatro equipos.
2. En **Banco de canciones**, carga archivos de tu computadora. Edita título, artista, ronda, inicio, duración, pista y respuesta alternativa. Usa **Probar fragmento** para comprobar el corte.
3. Prepara tres canciones por ronda y al menos una reserva asignada a **SUDDEN DEATH**. Desactiva **Modo demo** para jugar exclusivamente con archivos propios. Si ensayaste antes, elige **Reiniciar partida** para poner todos los contadores a cero.
4. Ajusta los puntos, las penalizaciones y los segundos de respuesta en **Rondas y puntos**. Prueba los volúmenes de música y efectos.
5. Conecta el proyector como pantalla extendida. Pulsa **Abrir pantalla**, mueve esa ventana al proyector y haz doble clic para ponerla a pantalla completa. Comprueba la salida de audio de la laptop.
6. Guarda un respaldo con **Exportar evento**. El JSON incluye configuración, metadatos y archivos de audio. Al importarlo comienza una partida nueva. Los puntos y el historial de una partida en curso se recuperan al recargar en el navegador original.

## Cargar una carpeta de música

Abre **Banco de canciones → Elegir carpeta** o usa **Seleccionar archivos** para elegir varios audios e imágenes juntos. Para `Somos uno - Tribu.mp3`, utiliza `Somos uno - Tribu.png` o `Somos uno - Tribu.jpg`. La revisión muestra el título, el artista y la portada antes de guardar. Selecciona la ronda del lote y pulsa **Importar**. Puedes usar una carpeta por ronda o cambiar la ronda de cada canción después.

Se admiten audios de hasta 100 MB y portadas de hasta 4 MB. Un audio sin imagen se puede importar. Los títulos y artistas repetidos y las imágenes sueltas se indican en la revisión. Las portadas se almacenan en IndexedDB junto a los audios y se incluyen en **Exportar evento**.

Para jugar solo con tu música, desmarca **Modo demo** en **Configuración → Tu evento** y pulsa **Guardar cambios**.

## Conducir una ronda

Reproduce el fragmento y elige la tribu que tiene la palabra. Inicia el cronómetro y marca correcta o incorrecta. Si hay un error, elige otra tribu para el rebote. Puedes mostrar una pista, revelar la canción y proyectar el marcador. **Siguiente reto** consume una canción y avanza manualmente. Tras nueve retos aparece el podio. Desde **Clasificación** puedes activar un desempate y volver a mostrar el podio.

**Pausa de emergencia** detiene la música y congela el cronómetro. Al reanudar, el host decide cuándo volver a lanzar el reloj o el audio. **Historial de acciones** permite deshacer y rehacer. En **Control de respuesta**, pulsa la tribu o su número y luego **Correcta** para sumar el valor de la ronda. Para una corrección manual usa + o − en la tarjeta del equipo. Puedes cambiar el importe en **Ajuste manual (pts)**. Estas correcciones conservan el número de aciertos. El visualizador del reproductor y de la proyección muestra las frecuencias del fragmento que suena.

Los atajos están en **Guía del host**. Espacio controla el fragmento, 1 a 4 seleccionan la tribu, T inicia el reloj, C y X califican la respuesta, R la revela, Z deshace y Esc activa o termina la pausa.

## Uso local y despliegue

```sh
npm run build
npm run preview
```

Sirve la carpeta `dist` mediante HTTP. Para un evento sin internet, instala las dependencias antes, compila en la laptop y mantén activo `npm run preview`. Fuentes, emblemas y melodías se sirven localmente. Prepara la partida en la misma dirección, puerto y perfil de navegador que usarás durante el evento. Borrar los datos del sitio elimina las canciones locales.

Netlify y Vercel tienen configuración incluida. El comando de compilación es `npm run build` y la salida es `dist`. El host abre en `/#host` y la proyección en `/#pantalla`. Ambas ventanas deben compartir origen y perfil del navegador. La sincronización opera dentro de la laptop.

## Código y verificación

- `src/domain` contiene los tipos, reglas, historial y estado público.
- `src/state` gestiona el host, la persistencia y la comunicación entre ventanas.
- `src/lib` contiene el reproductor, la síntesis de melodías, IndexedDB y los respaldos.
- `src/views` y `src/components` contienen el host, la preparación y las escenas para el público.
- `public/tribes` contiene los cinco artes del evento. Consulta [la arquitectura](docs/ARCHITECTURE.md) para ampliar el modelo.

Ejecuta `npm test` para comprobar las reglas de la batalla. Para las pruebas de navegador usa `npx playwright install chromium` y, después de compilar, `npm run test:e2e`. En Windows con Edge instalado puedes usar `$env:TRIBU_BROWSER='msedge'` antes del comando de pruebas.
