# Emergencias

[Auf Deutsch](notfall.de.md) · [In English](notfall.en.md) · [En français](notfall.fr.md) · [In italiano](notfall.it.md) · [Instalación](installation.es.md) · [Funcionamiento](betrieb.es.md) · [Traslado](umzug.es.md)

> Traducción hecha por una IA a partir del original alemán; ningún hablante nativo la ha revisado. En caso de duda vale el [texto alemán](notfall.de.md).

**Calma: cada dispositivo tiene su propia copia de las partituras y sigue funcionando sin el servidor.** El grupo puede ensayar y tocar
mientras lo resuelves. No desinstales las aplicaciones.

Cómo empiezan los comandos en tu caso está en la [tabla de Funcionamiento](betrieb.es.md).

| ¿Qué pasa? | Qué hacer |
|---|---|
| Nadie llega al servidor | 1. `diagnose`. 2. `logs` muestra los últimos mensajes. 3. Reinicia: `sudo systemctl restart songsetcentral` o `docker compose restart` |
| Algo no funciona tras una actualización | `rollback` |
| Se ha borrado algo importante | Mira primero en la papelera de la aplicación: durante 30 días se puede restaurar |
| No está en la papelera | [Restaurar una copia](#restaurar-una-copia) |
| El ordenador se ha roto o ya no está | [Empezar de nuevo con la copia](#el-ordenador-ya-no-está) |
| «Archivo de la base de datos dañado» o no se abren partituras | [Comprobar los datos](#comprobar-los-datos) |
| El disco está lleno | [Hacer sitio](#el-disco-está-lleno) |
| Un extraño conoce una contraseña | [Proteger la cuenta](#alguien-conoce-una-contraseña) |

## Restaurar una copia

1. `backups` muestra todas las copias, también las de la segunda copia.
2. `backup antes` guarda el estado actual, aunque esté roto.
3. `restore NOMBRE`. Después el servidor se reinicia.

Todo lo que se cambió después de la copia falta entonces en el servidor. Los dispositivos descargan de nuevo el estado del servidor; los
cambios que un dispositivo aún no había enviado no se pierden.

## El ordenador ya no está

Necesitas la segunda copia y su [clave](betrieb.es.md#copias-de-seguridad).

1. [Instala](installation.es.md) en un ordenador nuevo, sin configurar nada.
2. Escribe los ajustes `SSC_BACKUP_DIR` o `SSC_BACKUP_S3_…` como antes y reinicia.
3. `backup-key set CLAVE`
4. `backups` muestra las copias, `restore NOMBRE` recupera la más reciente.
5. Haz que la dirección apunte al ordenador nuevo y después `diagnose`.

Si solo tienes el archivo `….zip.ssc`: ponlo en una carpeta, indícala como `SSC_BACKUP_DIR` y sigue en el paso 3.

**¿No hay ninguna copia?** Entonces las partituras aún están en los dispositivos. Configura un servidor nuevo, y la persona que tenga más
canciones las comparte de nuevo con un grupo. Hasta entonces no quites nada de la aplicación.

## Comprobar los datos

`check` mira si la base de datos está intacta, si las referencias son correctas y si cada archivo sigue siendo exactamente como se subió. No
cambia nada.

`check repair` hace primero una copia y después arregla lo que se puede arreglar sin pérdidas: archivos que no pertenecen a nada, referencias
que no llevan a nada y archivos dañados de los que existe un segundo ejemplar sano. Lo que queda aparece en el mensaje: sube de nuevo esas
partituras o restaura una copia. Los archivos dañados indican que el disco se está estropeando.

## El disco está lleno

Mientras no quepa nada, el servidor no acepta cambios; leer sigue funcionando y no se estropea nada. Los dispositivos conservan sus cambios y
los envían más tarde.

1. Borra copias antiguas que no necesites (carpeta `backups`), pero nunca la única.
2. Vacía la papelera en la aplicación.
3. Reduce `SSC_BACKUP_KEEP` o usa un disco más grande.

## Alguien conoce una contraseña

- **De un miembro:** cambia la contraseña en `/account`. Eso cierra la sesión en todos los demás dispositivos.
- **De un admin:** lo mismo; después mira en «Registro» qué se ha cambiado y revoca las invitaciones ajenas.
- **El acceso del operador:** pon una contraseña nueva como al [crearlo](betrieb.es.md#página-del-operador). Comprueba en `/_/` si hay accesos
  ajenos.
- **La clave de las copias:** cambia el nombre del archivo `backup.key` en la carpeta `keys` y reinicia. La siguiente copia recibe una clave
  nueva. Las copias antiguas siguen necesitando la antigua; bórralas en cuanto haya suficientes nuevas.

Si han llegado datos de miembros a manos ajenas, puede que tengas que comunicarlo a la autoridad de protección de datos en 72 horas.

## Cómo están cifradas las copias

Para especialistas, por si algún día este programa ya no existe. El archivo empieza por la línea `SSCBACKUP1 <sal> <tamaño del trozo>`. Cada
línea siguiente es un trozo en Base64: 12 bytes de nonce, contenido, 16 bytes de verificación, AES-256-GCM. La clave de un trozo es
HMAC-SHA256 con la clave de las copias (mayúsculas y cifras, sin guiones) sobre el texto
`SSCBACKUP1:<sal>:<número desde 0>:<more o last>`, con el bit más alto de cada uno de los 32 bytes borrado. Unidos, los trozos forman un
archivo ZIP normal con `data.db` (SQLite) y la carpeta `storage`.
