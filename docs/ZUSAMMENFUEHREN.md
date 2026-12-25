# Text und Noten zusammenführen: gemessen

24 gemeinfreie Lieder, 14 deutsche und 10 englische (`test/support/lieder.abc` im App-Repo), jeweils mit zehn Arten, wie
jemand den Text aufgeschrieben haben kann. Die Zahlen entstehen bei jedem Testlauf neu:
`flutter test test/song_merge_test.dart --name Messung`.

- **Ohne Nacharbeit:** Der Song ist sofort fertig und kommt nicht in die Liste „Bitte ansehen“.
- **Unbemerkt falsch:** Eine Silbe oder ein Akkord sitzt an der falschen Note, und weder dieser Takt noch ein Nachbartakt ist markiert.
- **Silben** werden nur gemessen, wo die App sie selbst unterlegt.

### Noten mit Text

| Text, wie ihn jemand aufgeschrieben hat | ohne Nacharbeit | fertige Songs mit unbemerktem Fehler | Akkorde richtig | Akkorde unbemerkt falsch | Silben richtig | Silben unbemerkt falsch |
|---|---|---|---|---|---|---|
| wie im Buch | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| klein, ohne Satzzeichen | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| andere Tonart | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| andere Tonart, ohne Angabe | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| Tippfehler | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| Wörter fehlen | 54.2 % | 0 von 24 | 98.7 % | 0.0 % | – | – |
| Akkord verrutscht | 66.7 % | 1 von 24 | 98.4 % | 0.3 % | – | – |
| ohne Zeilen | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| Zeilen irgendwo | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| Akkorde nur in Strophe 1 | 100.0 % | 0 von 24 | 100.0 % | 0.0 % | – | – |
| **alle** | 92.1 % | 1 von 240 | 99.7 % | 0.0 % | – | – |

### Noten ohne Text

| Text, wie ihn jemand aufgeschrieben hat | ohne Nacharbeit | fertige Songs mit unbemerktem Fehler | Akkorde richtig | Akkorde unbemerkt falsch | Silben richtig | Silben unbemerkt falsch |
|---|---|---|---|---|---|---|
| wie im Buch | 83.3 % | 0 von 24 | 96.7 % | 0.0 % | 97.8 % | 0.0 % |
| klein, ohne Satzzeichen | 83.3 % | 0 von 24 | 96.7 % | 0.0 % | 97.8 % | 0.0 % |
| andere Tonart | 83.3 % | 0 von 24 | 96.7 % | 0.0 % | 97.8 % | 0.0 % |
| andere Tonart, ohne Angabe | 83.3 % | 0 von 24 | 96.7 % | 0.0 % | 97.8 % | 0.0 % |
| Tippfehler | 29.2 % | 0 von 24 | 85.6 % | 0.0 % | 85.7 % | 0.4 % |
| Wörter fehlen | 29.2 % | 0 von 24 | 73.9 % | 0.3 % | 72.2 % | 0.3 % |
| Akkord verrutscht | 54.2 % | 1 von 24 | 95.1 % | 0.3 % | 97.8 % | 0.0 % |
| ohne Zeilen | 83.3 % | 0 von 24 | 92.5 % | 0.0 % | 95.3 % | 0.0 % |
| Zeilen irgendwo | 83.3 % | 0 von 24 | 90.5 % | 0.0 % | 93.2 % | 0.0 % |
| Akkorde nur in Strophe 1 | 83.3 % | 0 von 24 | 96.7 % | 0.0 % | 97.8 % | 0.0 % |
| **alle** | 69.6 % | 1 von 240 | 92.1 % | 0.1 % | 93.3 % | 0.1 % |

### Noten ohne Text und ohne Bindebögen

| Text, wie ihn jemand aufgeschrieben hat | ohne Nacharbeit | fertige Songs mit unbemerktem Fehler | Akkorde richtig | Akkorde unbemerkt falsch | Silben richtig | Silben unbemerkt falsch |
|---|---|---|---|---|---|---|
| wie im Buch | 62.5 % | 0 von 24 | 92.8 % | 0.0 % | 91.5 % | 0.0 % |
| klein, ohne Satzzeichen | 62.5 % | 0 von 24 | 92.8 % | 0.0 % | 91.5 % | 0.0 % |
| andere Tonart | 62.5 % | 0 von 24 | 92.8 % | 0.0 % | 91.5 % | 0.0 % |
| andere Tonart, ohne Angabe | 62.5 % | 0 von 24 | 92.8 % | 0.0 % | 91.5 % | 0.0 % |
| Tippfehler | 20.8 % | 0 von 24 | 81.4 % | 0.0 % | 79.2 % | 0.0 % |
| Wörter fehlen | 25.0 % | 0 von 24 | 72.5 % | 0.3 % | 68.1 % | 0.3 % |
| Akkord verrutscht | 45.8 % | 1 von 24 | 91.2 % | 0.3 % | 91.5 % | 0.0 % |
| ohne Zeilen | 62.5 % | 0 von 24 | 83.3 % | 0.0 % | 83.5 % | 0.0 % |
| Zeilen irgendwo | 62.5 % | 0 von 24 | 80.1 % | 0.0 % | 79.3 % | 0.0 % |
| Akkorde nur in Strophe 1 | 62.5 % | 0 von 24 | 92.8 % | 0.0 % | 91.5 % | 0.0 % |
| **alle** | 52.9 % | 1 von 240 | 87.3 % | 0.1 % | 85.9 % | 0.0 % |

## Getrennte Wörter

| Sprache | Wörter, je Lied einmal gezählt | genau wie im Notenheft getrennt | unbemerkt falsche Silbenzahl |
|---|---|---|---|
| Deutsch | 353 | 353 | 0 |
| Englisch | 226 | mindestens 97 % | 0 |

## Einordnung

- Das Ziel, unter 2 % unbemerkte Fehler, ist überall erreicht.
- Die Regeln wurden an denselben Liedern entwickelt, an denen gemessen wird, und die Textzeilen stammen aus den Noten der Lieder. Mit fremden Dateien werden mehr Songs in die Liste kommen als hier; deshalb zählt der Rundgang in der [Prüfliste](PRUEFLISTE.md).
- Schwer bleiben Noten ohne Text **und** ohne Bindebögen: Dann verrät nichts, wo eine Silbe über mehrere Noten geht. Solche Phrasen werden markiert.
- Fehlen im Text ganze Wörter, landen die meisten Songs in der Liste. Das ist gewollt.
- Ein fremder Text auf Noten mit Text wurde in keinem Fall übernommen. Auf Noten ohne Text passt ein anderes Lied manchmal zufällig; deshalb werden nur gleiche Titel von selbst zusammengeführt.
