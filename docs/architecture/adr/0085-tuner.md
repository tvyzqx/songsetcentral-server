# ADR-0085: Tuner with the microphone

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

A musician who has only a phone at hand needs a second app to tune a guitar or a
bass. The owner wants to do this with setDING alone (#1804).

What exists today:

- setDING plays sound (the click of the drummer mode, `flutter_soloud`, ADR-0026)
  but records none. No library it uses gives the app the microphone signal.
- The Android manifest **removes** the microphone permission that the camera plugin
  brings along. The iOS usage text says that setDING does not record sound
  (ADR-0073), and the Play Console declaration says that there is no microphone
  permission (ADR-0067).
- The settings know the instrument and whether the bass has 4 or 5 strings (#940).

After the first version the owner asked for ukulele and violin, common alternative
tunings and tunings of one's own, stored under a name and picked from a menu (#1835).

Low notes are the hard part. The low B of a 5-string bass is 30.87 Hz: one period
lasts 32 ms, and the small microphone of a phone picks up the fundamental only
weakly. The overtones carry most of the signal.

## Decision

### Scope

- A **chromatic** tuner: note name and deviation in cents for any note, **plus the
  strings of a tuning**. The nearest string is found automatically.
- The **reference pitch** A4 is adjustable, 440 Hz by default, from 415 to
  466 Hz in whole Hz: with −/+ or typed in a dialog.
- Note names follow the B/H notation setting.
- The tuner opens **from the overview only** (ADR-0045). Live mode is unchanged.
- Not included: a tuning stored per song (such as an `x_tuning` directive),
  reference tones.

### Tunings

A tuning is a name and a list of notes, one per string, the lowest first. The
detection does not care where a tuning comes from.

- **Built-in tunings:**

  | Instrument | Tunings |
  |---|---|
  | Guitar | standard (E A D G B E), Drop D (D A D G B E), half a step down (Eb Ab Db Gb Bb Eb), DADGAD (D A D G A D), Open G (D G D G B D) |
  | Bass, 4 strings | standard (E A D G), half a step down (Eb Ab Db Gb) |
  | Bass, 5 strings | standard (B E A D G), half a step down (Bb Eb Ab Db Gb) |
  | Ukulele | G C E A with a high G (re-entrant) |
  | Violin | G D A E |

  Other variants, such as a ukulele with a low G or a baritone ukulele, are custom
  tunings.
- **Custom tunings:** a name and **1 to 12 strings**, each a note with its octave.
  A custom tuning starts empty or as a copy of a built-in one, and can be renamed,
  changed and deleted. Custom tunings are a **personal setting** (ADR-0027): synced
  across the user's devices, never seen by other band members. They need no new
  server collection or permission. An invalid stored entry is dropped, not the
  whole settings.
- **Selection:** a dropdown menu in the tuner lists chromatic, the built-in tunings,
  the custom tunings and an entry to edit them.
- **Preselection:** the tuner remembers the **last tuning chosen** (a personal
  setting). Without one, or when it was deleted, it takes the standard tuning of
  the instrument setting (guitar, bass with 4 or 5 strings, ukulele, violin); other
  instruments start chromatic.

### Audio input

- The package **`record`** streams 16-bit PCM, mono, on every platform setDING
  supports. Automatic gain, echo cancelling and noise suppression stay off, since
  they distort a decaying string.
- It sits behind an interface in `app/lib/audio/`, so tests feed signals without a
  microphone.

### Pitch detection

- **Own code in pure Dart**, based on the period of the signal (autocorrelation
  family, such as YIN or McLeod), not on the strongest frequency. The period stays
  right when the fundamental is weak.
- The analysis window is long enough for several periods of the low B. Readings are
  smoothed, and an unclear signal shows no note instead of a wrong one.
- Target, checked with synthetic signals: within 1 cent for a steady tone from B0 to
  E5, and no octave errors.

### Privacy and permissions

- The microphone is asked for when the tuner is opened, never at the start of the
  app. It runs only while the tuner is visible and stops when the app goes to the
  background.
- Audio is analysed in memory on the device. It is **never stored, logged or sent**.
- Without permission or microphone, the tuner says so; the rest of the app is not
  affected. The microphone is an optional feature on Android, so devices without
  one can still install setDING.
- The same PR updates the Android manifest, the iOS and macOS usage texts, the
  macOS audio input entitlement (needed with the hardened runtime, ADR-0080), the
  Play Console declaration and the privacy policy.

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **`record` and own pitch detection** (chosen) | All six platforms; BSD licence; maintained and widely used; detection testable and tunable for bass | A new dependency; the detection is our own code to maintain; Linux needs `parecord` installed |
| `flutter_recorder` | All six platforms; by the author of `flutter_soloud` | Far fewer users; native code built with the app |
| `mic_stream` | Simple stream | GPL, not allowed with our licence; no Windows, Linux or web |
| `flutter_audio_capture` | MIT licence | No Windows, macOS or web |
| `pitch_detector_dart` for the detection | Less own code | No release since April 2024; behaviour for the low B not under our control |
| Strings of guitar and bass in standard tuning only (the first version) | Smallest scope | Ukulele, violin and alternative tunings need a second app again (#1835) |
| Custom tunings on the device only | No sync | Has to be entered again on every device |
| Custom tunings shared per band | One definition for the whole band | Needs a new collection, server rules and permissions; tunings are personal |
| Reference tones only, tuning by ear | No microphone, no permission | Does not replace a tuner app |
| No tuner | No work, narrower app | A second app stays necessary |

## Consequences

- setDING asks for the microphone for the first time. Users and store reviewers see
  a new permission, so its purpose must be clear.
- On a loud stage a microphone tuner is unreliable. A pedal or clip-on tuner stays
  the better choice there; the website says so.
- Synthetic signals do not replace real instruments: each release that changes the
  detection is checked by hand with a guitar and a bass.
- The violin's E string (E5) is at the upper end of the 1-cent target; it has a
  test of its own.
- A tuning per song can build on the tunings later.

## Decision log

- 2026-12-16: Proposed. Owner decisions on the scope (#1804): chromatic plus the
  strings of guitar and bass in standard tuning; opened from the overview only.
- 2026-12-16: Accepted by the owner (#1804).
- 2026-12-16: Implemented (#1804). The owner tried the prototype on an Android phone:
  all strings were recognised. The audio worklet of `record` runs on the web under
  our Content Security Policy (`app/integration_test/web/tuner_test.dart`). The
  overview opens the tuner with a card of its own, since the app bar has no room
  left on phones. The reference pitch (430 to 450 Hz) is a personal setting.
- 2026-12-16: On iOS the tuner gives the audio session back when it stops (#1828):
  `record` leaves the whole app in *play and record*, where the click (ADR-0026)
  probably no longer reaches Bluetooth in-ears.
- 2026-12-19: Scope extended (#1835), owner decisions: ukulele (high G only) and
  violin; built-in alternative tunings Drop D, half a step down (guitar and bass),
  DADGAD and Open G; custom tunings with a name and 1 to 12 strings as a synced
  personal setting; a dropdown menu instead of the chips; the tuner remembers the
  last tuning chosen.
- 2026-12-19: Extension accepted by the owner (#1835).
- 2026-12-19: Owner decisions (#1834): the reference pitch ranges from 415 to
  466 Hz (baroque to high historical pitch; 430 to 450 Hz was too narrow), stays
  in whole Hz, and is also typed: tapping the value opens a dialog with a number
  field (`askText` with `digitsOnly` and `validate`).
- 2026-12-19: Extension implemented (#1835). Custom tunings are stored as one
  JSON text (`customTunings`), since the stored preferences hold no lists; the
  last tuning is its id (`tunerTuning`). Custom tunings are edited on a screen of
  their own (`/tuner/tunings`); deleting one offers undo instead of a
  confirmation (UI rules, section 6). Note names get the fallback fonts with ♭
  and ♯, which Roboto lacks.

## Open points

- Check on an iPad (TestFlight build): tune, close the tuner, start the click with
  Bluetooth in-ears.
