SCRIPTURE & SPEECH 2.3.1 — GitHub Pages + Supabase

RELEASE: Candidate for personal testing (not live-tested against Supabase).
This package preserves the original 35 weekly modules and 210 practice sessions.
The public Supabase project URL and publishable browser key are preconfigured in
cloud.js. No database password, service role key or secret key is required.

NEW IN 2.3.1: EASY HEBREW PRONUNCIATION
- Hebrew words now show the same easy pronunciation style as the lessons and the Greek
  (בְּרֵאשִׁית → be-re-SHIT, capitals = stressed syllable). The stress comes from the accent
  marks in the Hebrew text; the divine name is shown as a-do-NAI. Word cards also keep the
  scholarly transliteration (bərēʾšiyṯ). Words the source left without a transliteration are
  read from their vowel points.
- Update: upload reader.js, sw.js, cloud.js and README.txt.

NEW IN 2.3: PRONUNCIATION AND TAP-TO-HEAR WORDS
- Greek: every word now has its pronunciation under it, in the course's style (ὁ λόγος →
  ho LO-gos; capitals = stressed syllable). Hebrew keeps its transliteration. The option is
  now called "Pronunciation" for both languages and is on by default.
- Tap any word (Greek, Hebrew, or Spanish) to open its card: 🔊 Hear it, 🐢 Slowly, and how to
  say it. Greek and Hebrew cards still show meaning and parsing; Spanish cards show the syllables.
- Greek voice: "Classroom (Erasmian)" (default) or "Modern Greek", switchable on any Greek word
  card. Classroom Greek is read by a Spanish voice using the classroom pronunciation, because
  Spanish has the same pure vowels; it is also used for whole-verse Greek audio.
- Update: upload reader.js, sw.js, cloud.js and README.txt.

NEW IN 2.2.1: SOUND UNDER EVERY VERSE
- Every verse in the Read tab (Greek, Hebrew and Spanish) and every grammar example has
  sound buttons under it: 🔊 Greek or 🔊 Hebrew, 🔊 English, and 🔊 Español (when Spanish is
  shown). "Listen to all" reads the whole passage; "All in English" / "Todo en español" do the
  same in those languages; "Stop" ends it. "Sound buttons" hides or shows the buttons.
- Audio uses the device's own voices. Greek and Hebrew voices speak MODERN pronunciation
  (not Erasmian or academic Hebrew). If a device has no Greek or Hebrew voice, the app says how
  to add one (iPhone: Settings > Accessibility > Spoken Content > Voices; Android: Settings >
  Text-to-speech > Install voice data).

NEW IN 2.2: SPANISH BIBLE
- Read tab: a third text, "Biblia en español" (Versión Biblia Libre, all 66 books), shown
  verse by verse with the World English Bible beside it (English can be turned off).
  Tap 🔊 on a verse to hear it read with a Mexican Spanish voice, or use "Listen to all"
  and "Stop". Psalm titles appear above the psalm; footnotes are not shown.
- Spanish lessons: the Study page now has a weekly Bible reading (35 passages, e.g.
  Juan 1:1–18, Salmos 23, Lucas 15:11–32) with "Leer y escuchar" and "Mark read"
  (saved as done "read-S-<week>").
- Greek and Hebrew: a new "Español" option in the Read tab (and "Show Spanish too" in
  each grammar section) adds the Spanish verse under the English. Spanish uses English
  verse numbers, so Hebrew verses are matched through the English reference.
- "Save all texts for offline use" now includes the Spanish Bible (about 11 MB total).
- License: the Versión Biblia Libre is CC BY-SA 4.0. The app shows the required credit
  (bible/CREDITS.txt and the Read tab). The files in bible/s/ are an adaptation (footnotes
  removed, English added) and are shared under the same CC BY-SA 4.0 license.

NEW IN 2.1: READING THE ORIGINAL TEXTS
- Read tab: the whole Greek New Testament (Nestle 1904) and the whole Hebrew Bible
  (Westminster Leningrad Codex), chapter by chapter, with:
  * word-by-word English glosses under each word (can be turned off),
  * the World English Bible translation under each verse (can be turned off),
  * Hebrew transliteration and accent (cantillation) marks as options,
  * text size buttons,
  * tap any word: dictionary form, meaning in this verse and full parsing in plain
    English (e.g. "Verb — aorist active indicative, 3rd person singular" or
    "Verb — Qal wayyiqtol (past narrative), 3rd person masculine singular"). Hebrew
    words are split into their parts (prefix, word, suffix), each with its parsing.
  Hebrew verse numbers follow the Hebrew Bible; where English numbering differs
  (Psalm titles, Jonah 2, Joel 3, Malachi 4, etc.) the English number is shown.
- Weekly readings: each of the 35 weeks has a Greek passage (John, 1 John, then Mark,
  Luke, Matthew, Philippians, Romans, Ephesians) and a Hebrew passage (Genesis,
  Exodus, Deuteronomy, Joshua, Ruth, 1 Samuel, Jonah, Psalms, Isaiah, Micah). Open it
  from the Study page ("Read with translation") or the Read tab, and mark it read.
  Reading marks sync with your account (stored as done "read-G-<week>"/"read-H-<week>").
- Grammar in the original text: each Greek and Hebrew lesson now shows real verses
  where that week's grammar appears (highlighted and parsed), chosen from the week's
  reading, John/1 John (Greek) or Genesis/Ruth/Jonah/Psalms (Hebrew), plus a 5-question
  "Parse practice" quiz. Scores are saved as quizzes "text-G-<week>"/"text-H-<week>".
- Offline: books you open are saved automatically; the Read tab has "Save all texts
  for offline use" (about 8 MB download, kept even when the app updates).
- Sources and licenses: see bible/CREDITS.txt (public domain texts; MACULA data under
  CC BY 4.0, which only requires the credit shown in the app and in that file).
- Not included: the Apostolic Bible Polyglot interlinear (its English translation is
  copyrighted) and the edited Salkinson-Ginsburg Hebrew New Testament (copyrighted
  edition). The Torah/Nevi'im/Ketuvim PDFs were page images; the same Hebrew text
  (Westminster Leningrad Codex) is used in digital form instead.

DEPLOYING 2.2 (in addition to the six files below)
- Also upload reader.js to the repository root, and the whole bible folder (keep it
  as a folder: drag the bible folder itself into GitHub's "Upload files" page in
  Chrome or Edge). It has 136 files: plan.json, CREDITS.txt, g/ (28 files), h/ (40
  files), s/ (66 files, new in 2.2). Each file is under 2 MB.
- Updating from 2.2: upload index.html is not needed; upload cloud.js, sw.js, reader.js
  and README.txt only.
- Updating from 2.1: upload index.html, cloud.js, sw.js, reader.js, README.txt,
  bible/plan.json, bible/CREDITS.txt and the bible/s folder. g/ and h/ are unchanged.
- tools/ (optional, don't upload) contains the scripts used to build the bible folder.

BEFORE UPDATING
1. Open your current app. Use Progress > Export backup on each device that has
   unique Version 1 data. Keep those JSON files private and outside GitHub.
2. In Supabase ensure Authentication > URL Configuration has this site and redirect:
   https://munsw0629-oss.github.io/scripture-and-speech/
3. Ensure your study_progress table has user_id UUID primary key, progress JSONB,
   revision BIGINT, updated_at TIMESTAMPTZ and the previously executed RLS policies.
   Authenticated users must have SELECT, INSERT and UPDATE access to their own rows.
   Anonymous access must be revoked. Do not disable RLS to fix an error.
4. Email auth is required; minimum password length in the UI is 12 characters.
   Supabase default email delivery is for project-team addresses only. Configure
   custom SMTP before inviting other users or relying on public password reset.
   For a personal test you can use Authentication > Users > Add user to create
   your own test user (confirm the account if the dashboard offers that option).

DEPLOY
1. Extract this ZIP. Open the existing GitHub repository:
   https://github.com/munsw0629-oss/scripture-and-speech
2. Select Add file > Upload files. Upload these SIX files into the existing root:
   index.html, cloud.js, sw.js, manifest.webmanifest, icon-192.png, icon-512.png.
   README.txt is optional. Do not upload private backup JSONs or the ZIP itself.
3. Commit changes to main. Keep the existing GitHub Pages configuration.
4. After the Pages workflow succeeds, open the same website and reload. Existing
   installed apps may show the old cached release once; close all app windows and
   reopen online, or use Ctrl+F5 in Chrome/Edge. Avoid clearing site data before
   backing up old progress, because that deletes browser records.
5. The account panel at the top should display Scripture & Speech 2.0.

FIRST LOGIN AND MIGRATION
1. Create account with your email and a unique password of at least 12 characters.
   Confirm the email if required, then sign in. If using the default SMTP, choose
   an authorized project-team email address or create a test account in Supabase.
2. If you previously studied on this device, click Merge guest progress after
   signing in. Confirm only if those guest records are yours. Guest data stays as
   a local backup. Repeat separately on a second device if it has unique V1 data.
3. Click Sync now and check that the status says Synced. Wait until it does before
   switching devices. Check the study_progress row in Supabase Table Editor.
4. Sign in with the same email on a second device and check the same study notes,
   lesson completion, vocabulary cards and quiz scores. Add a test note there and
   verify it on the first device. Make a backup before testing conflicting edits.
5. Test an offline edit while signed in, reconnect and click Sync now. Test a
   separate account and confirm it cannot see the first account's study records.

SYNC BEHAVIOR AND LIMITATIONS
- Local writes are saved immediately, with cloud writes debounced while online.
  Cloud fetch also occurs on focus, reconnect, and periodically while visible.
  Sync pauses during note editing or an unfinished quiz, then retries; Sync now
  requests an immediate sync. It is not push-based realtime synchronization.
- Revision checks prevent stale cloud writes. Three-way merge retains unrelated
  changes. Conflicting versions of the same note are preserved in the note text;
  simultaneous changes to other entries prefer the local change (quiz conflicts
  favor the later timestamp when both values exist). The current lesson position
  prefers local changes when both devices changed it. Quiz history stores the
  latest attempt, as in Version 1. Use one active tab per device; concurrent tabs
  sharing the same local storage have not been tested.
- Offline use needs a successful cached app load and a usable cached sign-in
  session. First login, email actions, and syncing need internet. If the session
  cannot be restored, guest mode remains available; reconnect and reload to use
  the account. Guest data does not automatically migrate. Local cache is not
  encrypted and remains on the device after logout, so use trusted devices.
- Supabase JS 2.102.0 loads from jsDelivr; the service worker attempts to cache it
  for offline use. If the CDN fails, guest study remains available.
- Google/GitHub OAuth is not included, as OAuth providers need separate setup.
- This package contains email registration/login, email-based reset, and a
  password-change form with current password and optional reauthentication code.
  Actual email delivery, recovery, RLS enforcement, CDN, service worker lifecycle,
  and real phone installation must be verified against your deployed project.
- Browser tests used simulated auth and database calls, simulated local storage,
  and desktop/mobile viewport checks. The test environment blocked network access.
- Export backups regularly. Import replaces the current records and, when signed
  in, the change can sync to your account. Prefer Merge guest progress for V1.

SUPPORT: If sync fails, copy the error shown in the account panel; do not send
passwords, session tokens, secret API keys, or private database credentials.
