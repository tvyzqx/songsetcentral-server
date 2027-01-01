# Trasladar el servidor

[Auf Deutsch](umzug.de.md) · [In English](umzug.en.md) · [En français](umzug.fr.md) · [In italiano](umzug.it.md) · [Instalación](installation.es.md) · [Funcionamiento](betrieb.es.md) · [Emergencias](notfall.es.md)

> Traducción hecha por una IA a partir del original alemán; ningún hablante nativo la ha revisado. En caso de duda vale el [texto alemán](umzug.de.md).

| ¿Qué se traslada? | Camino |
|---|---|
| Todo el servidor a un ordenador nuevo | [Llevarse la copia](#todo-el-servidor) |
| Solo una asociación, una escuela o una banda a otro servidor | [Pasar la organización](#una-sola-organización) |

Cómo empiezan los comandos en tu caso está en la [tabla de Funcionamiento](betrieb.es.md).

## Todo el servidor

Cuentas, contraseñas, grupos, partituras y fechas se trasladan también.

1. **Antiguo:** `backup umzug`. Después cierra el servidor antiguo para que nadie cambie nada más.
2. Copia el archivo `umzug.zip` de la carpeta `backups` al ordenador nuevo. No está cifrado y lo contiene todo.
3. **Nuevo:** [instala](installation.es.md), pero **no configures nada**.
4. **Nuevo:** `restore umzug.zip`, con la ruta del archivo. Mac y Windows: pon el archivo en la carpeta `backups` y después `restore umzug`.
5. Haz que la dirección apunte al ordenador nuevo (dominio o router). Si es nueva: `address https://direccion-nueva`.
6. Inicia `diagnose` y comprueba en la aplicación que está todo.

Si la dirección no cambia, los demás no notan nada; sus dispositivos descargan de nuevo los datos una vez en la siguiente sincronización. Si
es nueva, todos conectan otra vez su aplicación con la nueva dirección y la misma cuenta.

**Si tienes una segunda copia configurada**, sobran los pasos 1 y 2: escribe en el ordenador nuevo los mismos ajustes `SSC_BACKUP_…`, pasa
la clave (`backup-key set CLAVE`), mira con `backups` lo que hay y restaura con `restore NOMBRE`.

La carpeta `keys` no se traslada. Por eso los enlaces de invitación antiguos no se pueden volver a mostrar; los ya enviados siguen valiendo.

## Una sola organización

Lo hacen juntos los operadores de los dos servidores. Ambos deberían tener la misma versión.

1. **Antiguo:** `org-export "Nombre de la organización"`. El mensaje indica el archivo. Con `without-private` al final, las notas personales
   y los archivos PDF de los miembros se quedan fuera.
2. Entrega el archivo de forma segura. Contiene todas las partituras y los nombres y correos de los miembros, pero ninguna contraseña.
3. **Nuevo:** `org-import /ruta/al/archivo.tar`. Funciona entero o nada; lo que ya hay allí no se toca.
4. Todos los miembros conectan su aplicación con el servidor nuevo. Quien aún no tenía cuenta allí elige su contraseña con «¿Has olvidado la
   contraseña?». Sin envío de correo, el operador crea el enlace: `password-link DIRECCIÓN`.
5. Solo cuando esté todo: cierra la organización en el servidor antiguo.

Si ya existe una cuenta con una dirección que nunca se confirmó, la importación se detiene y la indica. Si sabes que es la misma persona,
repítela con `link-accounts` al final.

No se incluyen: contraseñas, invitaciones, claves para páginas web ni el registro.

Con Docker, los archivos exportados y las copias están en el volumen. Así se sacan:
`docker compose cp songsetcentral:/songsetcentral/pb_data/backups/ARCHIVO .`
