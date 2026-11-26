# Duelos medievales de Triana

Aplicación independiente para el tema 6 de Geografía e Historia de 2.º ESO.

## Acceso

Los alumnos eligen grupo e introducen su código individual de ocho caracteres. El profesor entra desde **Panel del profesor** con su cuenta Google autorizada. El panel permite ver los tres grupos, descargar sus códigos, validar apuntes, dejar revisiones, registrar la asistencia y supervisar los duelos.

Los códigos y las listas personales se guardan exclusivamente en Firebase. No se publican en este repositorio. La configuración web de Firebase identifica el proyecto y no concede privilegios de profesor.

## Firebase

Se reutiliza el proyecto `duelos-historia2eso` con un espacio independiente llamado `duelosMedievalesV1`. Las reglas existentes de `duelosHistoria` se conservan. La aplicación anterior no se sustituye.

Los duelos se sincronizan mediante eventos inmutables de cada participante. Cada punto necesita un acuerdo de ambos y el resultado final dos confirmaciones. La clasificación se calcula reproduciendo esos eventos y no admite una puntuación arbitraria enviada por un alumno. Las reglas verifican autoría, clase, pareja única y bloques validados. No hay reconocimiento ni corrección automática de voz.

## Materiales

La carpeta `materiales/` contiene las infografías, guía de apuntes, preguntas con y sin respuestas, reglamento y prueba alternativa. Se pueden estudiar las respuestas, pero durante el duelo se contesta oralmente y de memoria.

## Desarrollo y verificación

`python3 make_rules.py` genera las reglas conservando la aplicación anterior. `python3 build.py` genera la página estática. `node test-duel.mjs` comprueba los tres marcadores y las confirmaciones. `npx -y firebase-tools@latest emulators:exec --only database --project demo-duelos "node test-rules.mjs"` comprueba los permisos sobre una base local ficticia.

La web se publica en GitHub Pages desde la rama main. Antes de usarla, hay que publicar las reglas y comprobar que `jorgelanchas22-hue.github.io` está entre los dominios autorizados de Firebase Authentication.
