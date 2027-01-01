# Instalar un servidor propio

[Auf Deutsch](installation.de.md) · [In English](installation.en.md) · [En français](installation.fr.md) · [In italiano](installation.it.md) · [Funcionamiento](betrieb.es.md) · [Traslado](umzug.es.md) · [Emergencias](notfall.es.md)

> Traducción hecha por una IA a partir del original alemán; ningún hablante nativo la ha revisado. En caso de duda vale el [texto alemán](installation.de.md).

El servidor conecta las aplicaciones Songvelope de tu banda, tu coro o tu asociación. Funciona en tu propio ordenador o servidor.
La aplicación también funciona por completo sin él; solo lo necesitas para compartir.

## 1. ¿Qué camino te conviene?

| Tienes … | Usa | Bueno para |
|---|---|---|
| un NAS de Synology, QNAP u otro, o ya usas Docker | [Docker](#docker) | uso permanente |
| un ordenador con Linux, una Raspberry Pi (64 bits) o un servidor alquilado | [Linux](#linux) | uso permanente |
| solo tu Mac o tu PC con Windows | [Mac](#mac) / [Windows](#windows) | probar, grupos pequeños |

El ordenador tiene que estar encendido para que los demás puedan sincronizar. Si está apagado, todas las aplicaciones siguen
funcionando y sincronizan más tarde. Espacio: unos 100 MB más las partituras del grupo. Memoria: 256 MB bastan para grupos pequeños.

## 2. ¿Desde dónde deben llegar los demás?

| Camino | Lo que necesitas | Resultado |
|---|---|---|
| **Solo en la propia red wifi** | nada | `http://192.168.…:8090`. Fuera de casa no se sincroniza; se hace en cuanto todos vuelven a la wifi. Sin https, alguien en la misma wifi puede leer los datos. |
| **Dominio propio** | un dominio que apunte al ordenador y los puertos 80 y 443 abiertos | `https://chor.example.org`. El certificado llega automáticamente. |
| **Túnel** (p. ej. Cloudflare Tunnel) | una cuenta con el proveedor y un dominio | https sin puertos abiertos. El proveedor puede técnicamente leer los datos. |
| **Red privada** (p. ej. Tailscale) | la aplicación del proveedor en cada dispositivo | accesible desde todas partes, nada queda abierto en internet |

No abras **nunca** el puerto 8090 directamente a internet: las contraseñas viajarían sin cifrar. Por eso la aplicación se niega a
usar una dirección pública sin https.

## 3. Instalar

### Docker

1. Crea una carpeta y guarda en ella [`docker-compose.yml`](../../install/docker-compose.yml) y
   [`zentrale.sh`](../../install/zentrale.sh) (para un NAS: [este archivo Compose](../../install/beispiele/nas/docker-compose.yml)).
2. Inicia: `docker compose up -d`
3. Muestra el código de un solo uso: `docker compose logs songsetcentral`

Con un dominio propio usa en su lugar [`docker-compose.https.yml`](../../install/docker-compose.https.yml):

```bash
echo "SSC_DOMAIN=chor.example.org" > .env
docker compose -f docker-compose.https.yml up -d
```

### Linux

Un solo comando (Debian, Ubuntu, Raspberry Pi OS de 64 bits, Fedora y otros con systemd):

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash
```

Con dominio propio y https automático:

```bash
curl -fsSL https://github.com/tvyzqx/songvelope-server/releases/latest/download/install.sh | sudo bash -s -- --domain chor.example.org
```

Si ya hay un servidor web delante, usa `--proxy` (consulta [Proxy inverso](#proxy-inverso-o-túnel)). Al final el script muestra la
dirección y el código de un solo uso; más tarde los muestra `sudo songsetcentral setup`.
El script habla alemán en un sistema en alemán y si no, inglés. Lo que dice el propio servidor (`diagnose`, `check`) sale también en
español, francés o italiano. `SSC_LANG=es` lo fija.

### Mac

1. Descarga `songsetcentral-server-…-macos-arm64.tar.gz` (Mac antiguos con Intel: `amd64`) y abre el archivo.
2. Haz doble clic en `Start Songvelope.command`. La primera vez macOS lo bloquea porque el programa no está registrado en Apple: abre
   **Ajustes del Sistema → Privacidad y seguridad** y pulsa **Abrir igualmente**.
3. Una ventana muestra la dirección y el código, y el navegador abre la configuración.

El servidor funciona mientras la ventana esté abierta.

### Windows

1. Descarga `songsetcentral-server-…-windows-amd64.zip`, haz clic en él con el botón derecho y elige **Extraer todo**.
2. Haz doble clic en `Start Songvelope.bat`. Si Windows avisa de una aplicación desconocida, pulsa **Más información → Ejecutar de
   todas formas**. En la pregunta del cortafuegos permite las **redes privadas**.
3. Una ventana muestra la dirección y el código, y el navegador abre la configuración.

El servidor funciona mientras la ventana esté abierta.

## 4. Configurar

1. Abre la dirección que se muestra, por ejemplo `http://192.168.1.20:8090/setup`.
2. Escribe el código de un solo uso y después el nombre de la organización, el primer grupo y tu cuenta.
3. Envía el enlace de invitación a los demás o enséñales el código QR.

![La página de configuración](bilder/setup-es.png)

Conecta tu propia aplicación en **Ajustes → Conectar un servidor** con la misma dirección y tu cuenta.

En la propia red wifi: asigna al ordenador una dirección fija en el router. Si aun así cambia, ajústala con el comando `address`
(más abajo); los demás conectan entonces su aplicación con la nueva dirección.

## 5. Hacer copias y restaurarlas

Cada noche a las 3 se hace una copia con todos los datos y archivos; se conservan las 14 últimas. Si el ordenador está apagado por la
noche, haz la copia a mano. Antes de cada actualización, el servidor hace una copia por sí solo.

**Configura una segunda copia en otro dispositivo.** Si no, al estropearse el ordenador se pierden también las copias.
Con `SSC_BACKUP_DIR` (carpeta) o `SSC_BACKUP_S3_…` (almacenamiento en línea) el servidor lo hace solo y cifrado: consulta
[Funcionamiento](betrieb.es.md#copias-de-seguridad). Una copia contiene todas las partituras y cuentas; guárdala en un lugar seguro.

| | Copiar ahora | Restaurar | Carpeta `backups` en |
|---|---|---|---|
| Linux | `sudo songsetcentral backup` | `sudo songsetcentral restore NOMBRE` | `/var/lib/songsetcentral/pb_data` |
| Docker | `./zentrale.sh backup` | `./zentrale.sh restore NOMBRE` | Volumen `data`; para sacarla: `docker compose cp songsetcentral:/songsetcentral/pb_data/backups .` |
| Mac (Terminal, en la carpeta del servidor) | `"./Start Songvelope.command" backup` | Cierra el servidor y después `"./Start Songvelope.command" restore NOMBRE` | `~/Library/Application Support/SongSetCentral-Zentrale/pb_data` |
| Windows | `"Start Songvelope.bat" backup` | Cierra el servidor y después `Restore backup.bat` | `%LOCALAPPDATA%\SongSetCentral-Zentrale\pb_data` |

Traslado a otro ordenador: [guía aparte](umzug.es.md). Si algo se ha roto: [Emergencias](notfall.es.md).

## 6. Actualizar

- **Linux:** `sudo songsetcentral update`
- **Docker:** `./zentrale.sh update`
- **Mac, Windows:** descarga el paquete nuevo, cierra el servidor antiguo e inicia el nuevo. Los datos están aparte y se conservan.

Si algo sale mal, `sudo songsetcentral rollback` o `./zentrale.sh rollback` recuperan la versión anterior con sus datos.
Mac y Windows: restaura la copia `before_update_…` y después inicia el paquete antiguo.

## 7. Ajustes

Linux: `/etc/songsetcentral/songsetcentral.env`, después `sudo systemctl restart songsetcentral`. Docker: archivo `.env` junto al archivo
Compose, después `docker compose up -d`. Mac y Windows: archivo `settings.env` en la carpeta de datos.

| Ajuste | Significado | Por defecto |
|---|---|---|
| `SSC_URL` | dirección pública para los enlaces de invitación | la de la configuración |
| `SSC_SMTP_HOST`, `SSC_SMTP_PORT`, `SSC_SMTP_USER`, `SSC_SMTP_PASSWORD`, `SSC_MAIL_FROM` | buzón para enviar correos; es más fácil en `/operator` → Funcionamiento. Si está aquí, solo vale esto | nada |
| `SSC_EMAIL_VERIFICATION` | Vacío: las cuentas nuevas confirman su dirección con un enlace en cuanto hay un buzón; se puede desactivar en `/operator` → Reglas. `off`: nunca. `required`: también todas las cuentas que ya existen | vacío |
| `SSC_IMPRINT_URL`, `SSC_PRIVACY_URL`, `SSC_TERMS_URL` | direcciones de tu aviso legal, tu texto de privacidad y tus condiciones de uso, si no los escribes en `/operator` | nada |
| `SSC_REGISTRATION` | `invite_only`: cuentas solo con invitación. `open`: cualquiera puede crear una | `invite_only` |
| `SSC_ORG_STORAGE_LIMIT_MB` | espacio por organización, `off` sin límite | `1024` |
| `SSC_BACKUP_CRON`, `SSC_BACKUP_KEEP` | hora y número de copias, `off` las desactiva | `0 3 * * *`, `14` |
| `SSC_TRUSTED_PROXY_HEADER` | cabecera en la que tu proxy indica la dirección de los visitantes | `none` |
| `SSC_BACKUP_DIR`, `SSC_BACKUP_S3_…` y otros | segunda copia, prueba, registro: consulta [Funcionamiento](betrieb.es.md#ajustes-de-funcionamiento) | nada |
| `SSC_LOG_DAYS` | días que se conservan los registros de acceso con direcciones IP | `7` |

Con Docker, el archivo Compose solo transmite los ajustes que figuran en él. Añade otros allí, en `environment`. La contraseña del correo
está sin cifrar en la base de datos y en las copias. `SSC_SETTINGS_KEY` (exactamente 32 caracteres) la cifra; **sin esa clave ya no se
puede restaurar una copia.** Guárdala aparte.

## Proxy inverso o túnel

El servidor escucha entonces solo en `127.0.0.1:8090` (Linux: `--proxy`, Docker: `SSC_LISTEN=127.0.0.1`). El proxy tiene que ofrecer
https, dejar pasar archivos de hasta 25 MB y poner él mismo la dirección de los visitantes.

Ejemplos listos con Docker, cada uno en una carpeta: [Caddy](../../install/beispiele/caddy) (el más sencillo, https automático),
[nginx](../../install/beispiele/nginx) (con certificado propio), [Traefik](../../install/beispiele/traefik).
Después, el comando `diagnose` comprueba si todo está bien. Para un proxy que ya existe:

```text
# Caddyfile, con SSC_TRUSTED_PROXY_HEADER=X-Forwarded-For
chor.example.org {
	reverse_proxy 127.0.0.1:8090
}
```

```nginx
# nginx, con SSC_TRUSTED_PROXY_HEADER=X-Real-IP
location / {
    proxy_pass http://127.0.0.1:8090;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    client_max_body_size 25m;
    proxy_buffering off;          # los cambios llegan al momento
    proxy_read_timeout 360s;
}
```

Cloudflare Tunnel: destino `http://127.0.0.1:8090`, con `SSC_TRUSTED_PROXY_HEADER=CF-Connecting-IP`. En la configuración escribe la
dirección pública `https://…`.

## Si algo no funciona

| Problema | Solución |
|---|---|
| Otros dispositivos no llegan a la dirección | ¿La misma wifi (no la de invitados)? Cortafuegos del ordenador: permite el puerto 8090 en la red privada. iPhone: activa **Ajustes → Apps → Songvelope → Red local**. |
| El enlace de invitación empieza por `127.0.0.1` | En la configuración había una dirección equivocada. Linux: `sudo songsetcentral address http://192.168.1.20:8090`. Docker: pon `SSC_URL`. Mac/Windows: `… address http://…` y reinicia. |
| No encuentras el código | Aparece en el registro cada vez que se inicia, hasta que el servidor esté configurado. |
| Contraseña olvidada, sin envío de correo | `sudo songsetcentral password-link DIRECCIÓN` o `./zentrale.sh password-link DIRECCIÓN` muestra un enlace con el que la persona elige una nueva contraseña. |
| Otra cosa no va bien | `sudo songsetcentral diagnose` o `./zentrale.sh diagnose` lo comprueba todo y dice qué hacer. |
| No llega el certificado | ¿El dominio apunta al ordenador? ¿Están redirigidos en el router los puertos 80 y 443? |

## Partituras y derechos

Comparte solo partituras que se puedan compartir: música de dominio público, arreglos propios o partituras con permiso. Quien opera el
servidor es responsable de los contenidos y de los datos personales de los miembros. Lee las
[indicaciones para operadores](rechtliches.es.md) antes de que participen otras personas.
