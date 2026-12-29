# Third-party notices

This server contains or ships the following third-party work. These notices must stay.

## setDING (MIT)

The hooks, migrations, tests and build scripts are derived from setDING
(https://github.com/setDING/setDING), commit `8a9b01b28570697569805c5189469b32637f5073`.
SongSetCentral is an independent project and is not affiliated with or endorsed by setDING.

    Copyright (c) 2026 The setDING authors

The full MIT licence text is in `LICENSE`.

## PocketBase (MIT)

The server bundle and the Docker image contain the unmodified PocketBase program
(https://pocketbase.io), version pinned in `Makefile`, checksum in
`tool/server/pocketbase.sha256`. Its licence is shipped next to it as `LICENSES/PocketBase.md`.

    Copyright (c) 2022 - present, Gani Georgiev

## QR Code Generator for JavaScript (MIT)

`server/pb_hooks/setup/qrcode.js` (https://github.com/kazuhikoarase/qrcode-generator, 2.0.4), unmodified.

    Copyright (c) 2009 Kazuhiko Arase

## Web app

`pb_public/` in the bundles is the web build of SongSetCentral (https://github.com/tvyzqx/SongSetCentral).
It is not covered by the MIT licence of this server but by MIT with the Commons Clause (free to use, change and
pass on, not to be sold): `LICENSES/SongSetCentral-app.txt`.
The licences of its packages are in `pb_public/assets/NOTICES`.
It includes Verovio (LGPL-3.0-or-later, https://www.verovio.org), unmodified, with its licence texts in
`pb_public/assets/assets/verovio/`.
It includes a reduced selection of Fluid R3 GM by Frank Wen (MIT) as the instruments for playback, with its licence in
`pb_public/assets/assets/soundfonts/LICENSE.txt`.
