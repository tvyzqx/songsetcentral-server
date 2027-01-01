# Funcionamiento del servidor

[Auf Deutsch](betrieb.de.md) · [In English](betrieb.en.md) · [En français](betrieb.fr.md) · [In italiano](betrieb.it.md) · [Instalación](installation.es.md) · [Traslado](umzug.es.md) · [Emergencias](notfall.es.md)

> Traducción hecha por una IA a partir del original alemán; ningún hablante nativo la ha revisado. En caso de duda vale el [texto alemán](betrieb.de.md).

Una vez configurado, el servidor necesita poco: de vez en cuando un vistazo a la página del operador y una actualización.

En esta guía, delante de cada comando va lo que corresponda a tu instalación:

| | Así empieza cada comando | Ejemplo |
|---|---|---|
| Linux | `sudo songsetcentral` | `sudo songsetcentral diagnose` |
| Docker | `./zentrale.sh` (pon el [archivo](../../install/zentrale.sh) junto al archivo Compose) | `./zentrale.sh diagnose` |
| Mac | `"./Start Songvelope.command"` | `"./Start Songvelope.command" diagnose` |
| Windows | `"Start Songvelope.bat"` | `"Start Songvelope.bat" diagnose` |

## Página del operador

Abre `https://tu-dirección/operator`. Allí administras todo el servidor:

| Sección | Qué se puede hacer |
|---|---|
| Resumen | números, y lo que necesita tu atención |
| Organizaciones | crear, cambiar el nombre, limitar el espacio, cambiar funciones, cerrar, recuperar, borrar para siempre |
| Cuentas | buscar, ver quién tiene qué función y dónde, enlace para una nueva contraseña |
| Reglas | bibliotecas privadas, Cantar juntos, copiar canciones, confirmar cuentas nuevas por correo |
| Aspectos legales | aviso legal, privacidad y condiciones de uso, con plantillas ([indicaciones](rechtliches.es.md)); quién ha aceptado qué texto y cuándo |
| Denuncias | bloquear, desbloquear o borrar contenidos denunciados |
| Funcionamiento | comprobación, copias de seguridad, espacio en disco, correo, errores |

Ves nombres, correos, funciones y números, pero ningún título de canción, letra, partitura ni fecha; solo en una denuncia, el título
denunciado. Las bibliotecas privadas aparecen únicamente como número. Lo que cambias en una organización figura en su registro como «Operador
del servidor».

El acceso es propio, no es tu cuenta de Songvelope. Se crea una vez:

- Linux: `sudo songsetcentral admin TU@CORREO`
- Docker: `docker compose exec songsetcentral /songsetcentral/pocketbase superuser upsert TU@CORREO CONTRASEÑA`

Con este acceso también se entra en la administración de la base de datos. Usa una contraseña larga y no la compartas.

## Organizaciones

Una organización es una asociación, una escuela o simplemente una banda. Un servidor puede tener todas las que quieras; no ven nada unas de
otras.

- **Crear:** escribe el nombre y elige quién la administra: alguien con cuenta en este servidor o un enlace de invitación. Quien lo abra será
  admin. Sirve una sola vez y durante 7 días.
- **Los grupos y las personas** los organizan los admins en la aplicación, en «Grupos» → nombre de la organización.
- **Cerrar** quita el acceso a todos los miembros. Durante 30 días se puede recuperar todo; después el servidor lo borra para siempre.
  **Borrar ya para siempre** pide el nombre de la organización. Las cuentas siempre se conservan.
- Una organización conserva siempre al menos un admin.

Si cualquier persona puede crear por sí misma una cuenta y una organización lo decide `SSC_REGISTRATION` (consulta los ajustes).

## Copiar canciones a la biblioteca propia

¿Pueden los miembros copiar para sí canciones de sus grupos y conservarlas al irse? Deciden tres niveles; manda el de arriba:

| Quién | Opciones |
|---|---|
| Operador, en «Reglas» | deciden las organizaciones y los grupos (por defecto), permitido en todas partes, no permitido en ninguna parte |
| Organización, en la aplicación, en «Reglas» | cada grupo decide (por defecto), permitido en todas partes, no permitido en ninguna parte |
| Grupo, en los ajustes del grupo | sí, no, o según el tipo: bandas sí, los demás no. Aquí los responsables siempre pueden |

«En ninguna parte» vale también para los responsables. La aplicación lo respeta; las versiones antiguas solo conocen el ajuste del grupo.
Técnicamente no se puede impedir una copia: quien ve una canción también puede exportarla.

## Bibliotecas privadas

Con ellas, una persona sincroniza sus propias canciones entre sus dispositivos. Los demás no las ven, tampoco los admins de sus
organizaciones. No están cifradas: quien administra la base de datos puede técnicamente mirar dentro.

En la página del operador eliges quién puede:

| Nivel | Efecto |
|---|---|
| Nadie (por defecto) | no hay bibliotecas privadas |
| Cualquier persona con cuenta | todos pueden activarla para sí |
| Cada organización decide | los admins lo permiten a sus miembros en la aplicación; al principio está desactivado. Basta con que una organización lo permita |

La activa siempre la propia persona. Tú fijas el espacio por persona; por defecto es 1 GB.

Si se retira el permiso, la biblioteca se puede leer y sincronizar en los dispositivos 30 días más; después el servidor la borra. En los
dispositivos queda todo. Con **Borrar ya** no esperas ese plazo. Las copias antiguas del servidor siguen conteniendo las canciones hasta que
ellas mismas se borran.

## Cantar juntos

Los responsables y quienes planifican pueden compartir una setlist durante 24 horas como máximo. Los invitados escanean un código QR y leen las
letras en el navegador, sin aplicación y sin cuenta. En `/operator` decides quién puede: nadie (por defecto), quienes planifican setlists, o que
cada organización decida. «Nadie» termina al momento lo que se esté compartiendo.

**Solo para el ámbito privado.** La mayoría de las letras están protegidas, y este ajuste no da a nadie derechos sobre ellas. Completa tu texto
de privacidad antes de que otros usen la función. Los invitados tienen que poder llegar al servidor: si solo está en la wifi, necesitan esa wifi.

## Comprobar qué falla

**Comprobar ahora** en la página del operador o el comando `diagnose` miran la dirección, https, el proxy, los archivos grandes, el tiempo real,
el correo, los permisos de escritura, el espacio y la hora. En cada hallazgo se indica qué hacer.

![La comprobación con tres indicaciones y sus soluciones](bilder/pruefung-es.png)

## Copias de seguridad

Cada noche a las 3 se hace una copia; se conservan las 14 últimas. **Está en el mismo ordenador.** Por eso, configura una segunda copia en otro
lugar:

**Carpeta**, por ejemplo la de un NAS montada o un disco USB:

```
SSC_BACKUP_DIR=/mnt/nas/songsetcentral
```

Con Docker, activa además la línea de `volumes` en el archivo Compose. El servidor tiene que poder escribir en la carpeta.
Linux: `sudo chown songsetcentral: CARPETA`, y el servicio necesita permiso para ello:
`sudo systemctl edit songsetcentral`, y dentro `[Service]` y `ReadWritePaths=CARPETA`.

**Almacenamiento en línea (S3)**, por ejemplo en Hetzner, Backblaze o en un segundo NAS:

```
SSC_BACKUP_S3_ENDPOINT=https://s3.example.org
SSC_BACKUP_S3_BUCKET=mi-bucket
SSC_BACKUP_S3_KEY=…
SSC_BACKUP_S3_SECRET=…
```

También se pueden usar los dos. Si una copia falla, el servidor lo intenta de nuevo cada hora y lo muestra en la página del operador.

**La clave.** Las copias están cifradas. El servidor crea la clave con la primera copia. Muéstrala con `backup-key` y apúntala, mejor en papel o
en un gestor de contraseñas. **Sin ella las copias no sirven de nada, y en las propias copias no figura.**

**La prueba.** Cada domingo el servidor restaura la última copia en una carpeta vacía, desde la segunda copia si la hay, y lo comprueba todo. Para
hacerlo ya: **Probar la restauración** o `trial-restore`.

![Las copias en la página del operador](bilder/sicherungen-es.png)

## Actualizar y volver atrás

| | Nueva versión | Volver a la anterior |
|---|---|---|
| Linux | `sudo songsetcentral update` | `sudo songsetcentral rollback` |
| Docker | `./zentrale.sh update` | `./zentrale.sh rollback` |
| Mac, Windows | descarga el paquete nuevo, cierra el servidor antiguo, inicia el nuevo | restaura la copia `before_update_…` y después inicia el paquete antiguo |

Antes de cada actualización, el servidor hace una copia por sí solo. `rollback` devuelve el programa y los datos al estado anterior a la
actualización. **Lo que se ha cambiado desde entonces falta en el servidor.** Queda en la copia `before_rollback_…`, y en los dispositivos se
conservan los cambios aún no enviados.

## Cuentas

- **Página de la cuenta** para todos: `https://tu-dirección/account`. Allí cada persona cambia su contraseña, cierra la sesión en todos los
  dispositivos y descarga sus datos en un ZIP.
- **Contraseña olvidada, pero sin envío de correo:** `password-link DIRECCIÓN` muestra un enlace que vale 30 minutos. Dáselo solo a esa persona.
- **Configurar un buzón:** `/operator` → Funcionamiento → Correo. El servidor de correo, el puerto, el usuario, la contraseña y el remitente te los
  da tu proveedor. Solo se guarda si sale un correo de prueba para ti. La página no vuelve a mostrar nunca la contraseña.
- **Confirmar cuentas nuevas:** con un buzón, las personas nuevas reciben un enlace por correo. En la página a la que lleva leen tus condiciones de
  uso y las aceptan; solo entonces pueden iniciar sesión. Las cuentas existentes no se ven afectadas. Si a alguien no le llega ningún correo, ayuda
  `password-link DIRECCIÓN`; la nueva contraseña confirma también la dirección. Las aplicaciones anteriores a 0.1.17 no explican la espera del
  correo. Para desactivarlo: `/operator` → Reglas.
- **Probar el correo:** `test-mail TU@CORREO` o el botón de la página del operador. Si el servidor de correo no acepta un mensaje, el servidor lo
  sigue intentando durante un día.

## Administrar una organización

En la aplicación, también en el navegador, en «Grupos» → nombre de la organización: grupos, personas y sus funciones, invitaciones, reglas,
espacio, registro y el cierre de la organización.

En la página de la cuenta, los admins ven además su organización y los responsables su grupo:

- crear **invitaciones** con fecha de caducidad y número máximo, verlas y revocarlas
- **espacio** por grupo
- **registro:** quién ha cambiado funciones, invitado, quitado o borrado. Se borra a los 90 días
- **acceso para la página web del grupo:** más abajo

![La administración con invitaciones y registro](bilder/verwaltung-es.png)

## Fechas en la página web propia

Un admin activa el acceso, y los responsables crean una clave para fechas, setlists o títulos de canciones. Con ella el servidor nunca entrega
letras, partituras, notas ni nombres de personas. Ejemplo:

```html
<ul id="fechas"></ul>
<script>
  fetch("https://tu-dirección/api/ssc/read/events", { headers: { "X-SSC-Key": "ssc_…" } })
    .then((r) => r.json())
    .then(({ items }) => {
      for (const t of items) {
        const li = document.createElement("li");
        li.textContent = new Date(t.starts_at).toLocaleString("es-ES") + " " + t.title + ", " + t.location;
        document.getElementById("fechas").append(li);
      }
    });
</script>
```

La clave queda entonces en el código de tu página web. No pasa nada, porque solo da acceso a datos que también podrían estar en un cartel. Si ya
no la quieres, revócala.

## Ahorrar espacio

Los archivos iguales ocupan espacio una sola vez; de eso se encarga el servidor cada noche (ahora mismo: `dedupe`). Lo borrado queda 30 días en la
papelera.

## Ajustes de funcionamiento

Dónde se ponen lo dice la [instalación](installation.es.md#7-ajustes).

| Ajuste | Significado | Por defecto |
|---|---|---|
| `SSC_BACKUP_DIR` | carpeta para la segunda copia | nada |
| `SSC_BACKUP_S3_ENDPOINT`, `_BUCKET`, `_KEY`, `_SECRET`, `_REGION`, `_PREFIX` | almacenamiento en línea para la segunda copia | nada |
| `SSC_BACKUP_COPY_KEEP` | número de copias que se conservan en cada destino | `30` |
| `SSC_BACKUP_ENCRYPT` | `off` desactiva el cifrado de las copias | `on` |
| `SSC_BACKUP_KEY` | clave propia en lugar de la creada, al menos 16 caracteres | se crea sola |
| `SSC_BACKUP_TEST_CRON` | momento de la prueba, `off` la desactiva | `41 4 * * 0` |
| `SSC_AUDIT_DAYS` | días que se conserva el registro, `0` no escribe ninguno | `90` |
| `SSC_LANG` | idioma de los comandos: `de`, `en`, `es`, `fr` o `it` | el del sistema |
