# Arquitectura · TRIBU Batalla Musical

Diseño definido antes de implementar. Aplicación React + TypeScript + Vite, sin backend. Las rutas hash permiten publicar dist en cualquier hosting estático.

## Modelo

EventConfig contiene identidad, cuatro Team, cuatro RoundConfig, tiempos, penalizaciones y volúmenes. Song contiene metadatos, dificultad, referencia de audio en IndexedDB, clip, respuesta alternativa, pista e imagen. Game contiene escena, ronda, reto, equipo, reloj, aciertos, canciones usadas y adjudicaciones. ScoreTransaction registra cambios de puntos con identificador único. History guarda instantáneas reversibles acotadas a 100 acciones.

## Estados

welcome → event → game → teams → round → challenge → selected → timer → correct/incorrect → reveal → scoreboard. El host elige cada transición. transition, paused, tiebreak y podium son escenas adicionales. El siguiente reto es siempre manual. Un reto solo puede recibir una adjudicación correcta, incluso tras repetir el audio. Undo restaura puntajes, usados, escena y adjudicaciones; redo reaplica la misma acción. La selección se limita a tres retos por ronda principal; desempate usa reservas sin límite fijo.

## Capas y componentes

- domain: modelos, datos demo, reducer puro y proyección pública.
- lib: IndexedDB, importación/exportación validada, síntesis WAV y audio.
- state: Context del host, persistencia y canal de proyección.
- components: shell, botones, modal, emblemas, scoreboard y escena compartida.
- views: Host, Settings, SongBank, Rankings, History, Guide y PublicScreen.

## Sincronización

El host es la única autoridad. Un Web Lock evita dos hosts activos en un mismo origen. PublicScreen solo recibe PublicState sanitizado: no contiene respuestas, artistas, archivos ni historial. BroadcastChannel lleva snapshots versionados, solicitud de estado y heartbeat de la pantalla. Una copia pública en IndexedDB permite reabrirla. El fallback de eventos storage mantiene la proyección sin BroadcastChannel. El temporizador guarda deadline y remaining, con timestamps; las vistas recalculan el restante. La pausa congela el tiempo. El audio solo existe en el host.

## Persistencia y portabilidad

IndexedDB guarda la partida y la proyección en una misma transacción. La versión anterior se lee de LocalStorage y sus claves se retiran después del primer guardado confirmado. IndexedDB guarda blobs de audio. Archivos WAV sintéticos originales dan una demo sin música protegida. El backup JSON versionado incluye configuración y audios codificados en base64; se valida antes de reemplazar el evento. La importación y el reinicio requieren confirmación. Las escrituras muestran errores de cuota y no simulan un guardado exitoso. Las fuentes y emblemas se distribuyen localmente.
