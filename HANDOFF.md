# SKYE Sentinel-AI — Handoff (v17, Prompt 139b is next; updated 2026-12-29)

Paste this into a new chat to resume. Project: FastAPI + Firebase (Firestore/RTDB/Storage) backend, Next.js/TypeScript frontend. Indoor BLE positioning → safety alerting (man-down, collision, patrol compliance) → real-time patrol tracking and reporting. Plus a VIGI camera integration: alarm events, health, discovery and live video. **Where it stands:**
- **Prompt 133 (Ghost Patrol) is done.** Herman accepted its live check on 29 Dec. It raises an alert when a guard's beacon is at a checkpoint but the camera linked to it sees no person. Pushed and on `main` since 29 Dec, 20:38. The live check had one false alert, traced to the camera's detection area. See "Prompt 133", also for the steps that didn't run.
- **Prompt 149 (zones keep the shape drawn) is done, pushed and on `main`.** A zone keeps the corners drawn, and where zones overlap the smallest wins. See "Prompt 149".
- **Prompt 139 (positioning, record and compare) is done, with no code changed.** **139b, its calmer dot, is next** (Herman, 29 Dec, evening), and Herman is writing its prompt. The choice was the split: the map's dot gets its own calm position, from each AP's last 3 reports and a calmer filter, while man-down, collision and patrol keep today's. See "Prompt 139".
- **Man-down:** the overnight test at the weak spot passed on 29 Dec. But on the afternoon of 28 Dec a still beacon somewhere else got 286 false moves and no red. **That fault is open, for Prompt 147c** (Open #43), after 139b. Man-down is at 60.
- **147b's rule, F5t60, is the man-down rule in use:** a move counts when 3 of the last 5 exact fixes are 2 m or more from the anchor; the anchor stays frozen for 60 s after a move, then settles to the median.
- **Commits are made in a new way since 29 Dec:** the session prepares an `.mbox` file in a clone, and Herman runs `git am` and the pushes. See "Working methodology".

**Next up:** Prompt 139b (the calmer dot, against the flickering position on the map), then 147c (man-down), 151 (an AI uniform check on camera frames) and 150 (the collision warning), then 137, 144 (the movement log), 138, 140 and 141. The full order is under "Where things stand".

**This replaces v16** (written earlier the same evening), which is in git history: `git show b5eaea5:HANDOFF.md`, on `main`. v15 is `git show d4db3d7:HANDOFF.md`, v14 `git show fde2ec5:HANDOFF.md`, v13 `git show b623aa5:HANDOFF.md`, v12 `git show 2a627af:HANDOFF.md`, v11 `git show e632d13:HANDOFF.md` (its first commit was `075e9a6`), v10 `git show a6ee040:HANDOFF.md`, v9 `git show a1121ea:HANDOFF.md`, v8 `git show 5bb495f:HANDOFF.md`, v7 `git show 2975863:HANDOFF.md`, v6 `git show 2f00309:HANDOFF.md` and v5 `git show 56882ff:HANDOFF.md`. **v17 was written on 29 Dec at about 20:50** as one docs commit straight on `main`, as the v11 docs were. It changes the order, 139b's notes and the push state; nothing was built. **v8 to v17 were written on a different PC from v7** (see "This PC" under "Environment quirks"); the parts marked "Intern laptop" describe the old machine. **Since v10 this file holds no device addresses, MACs, key IDs, device UUIDs, the project ID or real floor, building and zone names** (Herman, 18 Nov; zones since 29 Dec): read them live, from the Firestore records, the heartbeats and `ipconfig`. **Check every claim here against the current code, git history and data before relying on it.**

## Where things stand (29 Dec)

- **Prompt 133 (Ghost Patrol) is done: live check accepted by Herman on 29 Dec.** See "Prompt 133" below.
  - **The commits:** `38f3e13`, `a43cfe3`, `6fae38b`, `a48ca2d`, `91eba52` and `a01787a`, applied by Herman at 14:12 with `git am`; `dd00515` (30 s as the default) at 20:16, after the live check; HANDOFF v16 (`b5eaea5`) at 20:35.
  - **Pushed on 29 Dec:** Herman pushed `fix/133-ghost-patrol` and fast-forwarded GitHub's `main` to `b5eaea5` at 20:38, then switched the live tree to `main` at the same commit. (v16 itself still says "not pushed", because it was written just before.) The backend has run 133's code since 20:18.
  - **Patrol is off again** and the test alerts are resolved (Herman, 29 Dec).
- **Prompt 149 (zones keep the shape drawn, and the smallest wins) is done, pushed and on `main`.** Live check accepted on 29 Dec. See "Prompt 149" below.
  - **Pushed on 29 Dec:** Herman pushed `fix/149-zone-shapes` (`44d3fe5`, `3fefc1b` and HANDOFF v15) at 13:52, fast-forwarded GitHub's `main` to `d4db3d7` and reset the local `main` to `origin/main`. (v15 itself still says "not pushed", because it was written just before.)
- **Prompt 139 (positioning, record and compare) is done: STOP 2 accepted on 28 Dec.** No code changed. The chosen change is Prompt 139b, **which is next**; Herman is writing its prompt. See "Prompt 139" below.
- **Man-down has one open fault** (Open #43): a still beacon got no red on the afternoon of 28 Dec. The overnight test at the weak spot passed.
- **Prompt 148 (the dashboard and editor fixes) is done, pushed and on `main`.** Built on 22 Nov, V5 confirmed by Herman on 27 Dec. See "Prompt 148" below.
  - **Pushed on 27 Dec:** Herman pushed `fix/148-dashboard-editor` at 23:12 and fast-forwarded GitHub's `main` to `fde2ec5` at 23:13, then reset the local `main` to `origin/main`. That's 148's 11 commits and HANDOFF v14. (v14 itself still says "not pushed", because it was written just before.)
  - **Report:** `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\148\report.md` (DIAGNOSE, the build, V1–V4, V5 with Herman's results, and the L7 recheck).
- **Prompt 147b (a move is 3 of the last 5 fixes, and the anchor settles) is accepted (Herman, 22 Nov), pushed and on `main`.** See "Prompt 147b" below.
  - **Pushed on 22 Nov:** Herman pushed `fix/147-man-down-still` (`2a627af`) and `fix/147b-man-down-moves` (`b623aa5`) at 12:32, then fast-forwarded GitHub's `main` to `2a627af` and `b623aa5` at 12:32–12:33, and reset the local `main` to `origin/main` at 12:33. No merge commits.
  - **Its commits:** `9788ddf` (the rule, the settings and the suites), `2013683` (`SYSTEM_OVERVIEW.md`), `b5f100d` and `3235c32` (the Patrol Reports map fix and its `SYSTEM_OVERVIEW.md` line), and HANDOFF v13 (`b623aa5`), on top of 147's three.
  - **The live tree** ran 147b's code from 20 Nov at 22:57:53 (the map fix from 21 Nov at 00:43:20). The backend code didn't change again until 149, on 29 Dec: 148 is frontend only.
  - **The live check (V5), 20–22 Nov:**
    - L1 passed.
    - L2 passed, in a redo on 22 Nov.
    - L3 passed for `worker-001` and failed for `guard-001` (STOP 3). The reruns point to the weaker guard beacon at a weak spot. That's Herman's reading; the one detail that fits less cleanly is under "Prompt 147b".
  - **Herman's decisions (22 Nov):** 147b is accepted, F5t60s25 is kept as a candidate rule, and the guard beacon is to be replaced.
  - **Man-down is back at 60:** saved at 11:59:49 on 22 Nov. The log has the save, and the value is from Herman's check of the page.
  - **Reports** (`D:\DOWNLOAD\Y3S2\FYP\skye-scratch\147b\`):
    - `report.md`: the build and V1–V4;
    - V5 and what followed: `v5\`, `sweep2\`, `side-by-side\` and `worker-far-spot\`, each with a README.
- **Prompt 147 (three fixes in a row) is superseded by 147b.** Its live check failed at L1.3 on 20 Nov, and Herman called a STOP. Its three commits sit under 147b's, on `main` since 22 Nov. See "Prompt 147".
- **`main` holds everything up to 133 and HANDOFF v16** (`b5eaea5`), and this file's v17 commit once Herman has applied it. On 19 Nov Herman's fast-forward pushes took it to `a6ee040` (136, 142, 145 and 143, 40 commits ahead of `2975863`), then the two v11 commits; on 22 Nov to `b623aa5` (147 and 147b); on 27 Dec to `fde2ec5` (148 and v14); on 29 Dec to `d4db3d7` (149 and v15) and `b5eaea5` (133 and v16). No merge commits.
- **The hardware is live every day** (Herman, 18 Nov), so the "dock day" of earlier versions no longer applies.
- **The combined live checks ran on 19 Nov, from about 00:00 to 03:17.** Herman ran them and wrote the results in `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\live-checks\combined.md`, which stays out of the repo because it names devices and floors. Claude checked the results against the backend logs and Firebase.
  - **136's V6 passed.** L1: with the Omada IoT Transport Stream off from 01:23:55 to 01:33:02, one POSITIONING OFFLINE came at 01:25:02, both beacons' "holding the signal-loss alert" lines at 01:26:03, and no false man-down. L2: with two APs off, an amber at the third AP's spot, then a red 37 s after the last AP returned. L3.1: a signal-loss red 2 min 51 s after the beacon went off. L3.2: the real worker's two collisions with the simulated forklift came while its beacon was really on. None named it after the beacon went off, while the simulated pair kept colliding.
  - **142's V5 passed.** L1, L3, L5 and L6 passed on 19 Nov, and L2 apart from L2.2. L2.2 and L4.1 passed on an earlier run of Herman's; the 19 Nov logs don't show them. L3.2 showed that zones don't keep their shape (Open #33), and L5.2 that the dashboard forgets the chosen floor (Open #34).
  - **143's L6:** L6.1 to L6.3 passed, and the backup floor's three placements from the online list were named by their IPs. L6.4 (optional) didn't run. The third AP had already been placed by hand at 00:02, so L6.5's name check was done on the backup floor and cancelled. Herman chose not to wait for L6.6's 60-minute reds, and none came (Open #31).
  - **The red man-down's restart test passed** (Open #1).
  - **At the end (04:23):** Safety Settings back at 60, no test firewall rule, three APs, the camera and both beacons live, one active floor, and the night's last 8 test alerts resolved (04:17–04:18). 42 older alerts, from 6 Oct to 18 Nov, stay unresolved.
- **The Intern laptop is gone** (Herman, 19 Oct). Work continues on a second clone at `D:\DOWNLOAD\Y3S2\FYP\SKYE` (Windows user `User`). How it differs is under "This PC" in "Environment quirks".
- **The Prompt 134 review is lost.** It lived only on the Intern laptop's local branch `review/134` and was never pushed. What survives: the fix plan below, the non-security findings this handoff describes, and the IDs of fixed findings in commit messages. The unfixed `SEC-xx` findings are gone, so Prompt 137 needs a fresh security pass, kept out of the public repo.
- **Prompt 136 (man-down and collision correctness) is on `main`.** 7 commits (`73f131a`..`3ab8adc`): COR-02, COR-04, COR-03, CON-03, REL-01, COR-06 and the frontend's amber alerts. V1–V5 passed on 20 Oct, and **V6, the live check, passed on 19 Nov.** Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\136\report.md`.
- **Prompt 142 (floors and APs) is on `main`:** 8 commits (`4bcf64c`..`e9d824a`). Several active floors, AP status colours, calibration memory, AP removal, and a dashboard-map fix (`e9d824a`, confirmed live on 3 Nov: markers on 14 of 14 loads). **V5, the live check, passed on 19 Nov,** with L2.2 and L4.1 from an earlier run of Herman's. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\142\report.md`, with `live-check-findings.md` next to it.
- **Prompt 145 (alerts that stay dismissed) is on `main`:** 5 commits (`d070aa7`..`1c5f206`), then the v9 commit (`a1121ea`). An admin's ✕ or Dismiss all closes a critical pop-up for everyone, and a restarted backend doesn't repeat a stillness alert for someone who hasn't moved. **V5, the live check, passed on 17 Nov** (L1 and L2; Herman skipped L3). See "Prompt 145" below. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\145\report.md`.
- **Prompt 143 (the Floor Plans tab) is on `main`:** 13 commits (`57ba273`..`102e60e`), then the v10 commit (`ffd6a7d`). Placement guides measured from the room's walls, which way each camera faces, a red Deactivate, devices named by their IP, and Safety Settings that won't save numbers it didn't load (Open #29). **V5, the live check, passed on 17–18 Nov, and L6 (names from the IP) on 19 Nov,** apart from its optional L6.4. See "Prompt 143" below. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\143\report.md`.
- **13–14 Nov, the stuck AUTHENTICATING screen.** On 13 Nov a freshly compiled `/dashboard` sat on AUTHENTICATING. React's first commit came 120 s late (high confidence); the likely cause is that `next dev` rewrote `app/layout.js` while the browser was downloading it, so webpack waited out its 120 s chunk timeout (inferred). The fix is **`5f70fb7`**, committed by Herman on `fix/142-floors-aps` (message "stuck AUTHENTICATING screen"): a one-time reload at 20 s, a "taking longer than it should" hint, and an error screen with Retry when the account check fails. See Open #24.
- **Pushed on 14 Nov:** Herman pushed `fix/142-floors-aps` (`5f70fb7`) to GitHub. It contains 136's commits, so all 16 are public; the `.env` scan of the range found none of the real values.
- **Pushed on 17 Nov,** at Herman's word: `fix/145-alerts-stay-dismissed` with `-u`, then the v9 commit. It carries 142's `9f28798`, so that commit is public too, and GitHub's `fix/142-floors-aps` has since moved to it. The `.env` scan of the range found none of the real values.
- **Pushed on 18 Nov,** at Herman's word: `fix/143-floor-plans-tab` with `-u` (`102e60e`), then the v10 commit. The `.env` scans of the range found none of the real values, and no commit in it adds a real floor or building name.
- **The camera status colours are committed** as `9f28798` (16 Nov, at Herman's word), the newest commit on `fix/142-floors-aps`, in 7 frontend files (`DeviceStatusPanel.tsx`, `APCCTVEditor.tsx`, `ApIcon.tsx`, `CameraPanel.tsx`, `CctvIcon.tsx`, `FloorMap.tsx` and `useCCTVHeartbeats.ts`). Camera icons go green, red or grey like the APs. Green means port 554 answers at the registered IP; the login state stays in the panel's Health check row.
- **The camera on this PC** isn't the one measured on 5 Oct (see "Hardware and network"). Live view works since go2rtc and ffmpeg were installed on 14 Nov. It runs firmware 3.4.0 Build 260910 (Herman, 18 Nov). Its alarms and OpenAPI work: 2,644 alarms arrived from 19 Nov to 28 Dec and 533 on 29 Dec up to 16:26, all of those answered 200 (Open #22), and its health check logs in (Open #23).
  - **It was moved on 29 Dec at about 14:49, and Herman redrew its detection area at about 15:09.** It was also without power from about 15:26 to 15:31. After either, check that `People` rows still arrive in the camera panel (see "Prompt 133").
- **The floor set-up changed on 13–14 Nov and again on 19 Nov** (backend logs). At 19:44 on 13 Nov the old floor's three APs and its camera were removed through the dashboard, and that floor was deactivated. Since 00:30 on 14 Nov the active floor is another floor of the same building. **Since 00:02 on 19 Nov all three APs are placed on it** (two EAP660 HD and the EAP770), with the camera, so a beacon heard by all three gets exact fixes. The simulators need an active floor with at least three APs placed.
  - **The floor plan was corrected in the app on 28 Dec:** the scale at 15:57, two AP spots at 15:58 and 16:01. It now matches the tape within 1 cm; before, it was 7% too big. So positions and distances in older logs are on the old plan.
  - **The other two floors (29 Dec, from the log and 149's live check, not a Firestore read):** both inactive. The backup floor has no APs, and its old test zone was deleted at 12:44 (Open #32). The third floor was used for 149's live check, activated for about a minute, and its scale was put back exactly. **No floor had a zone at 13:10 on 29 Dec,** when the check's nine test zones were deleted.
- **Last check at 20:44 on 29 Dec** (read-only): the backend (:8000), `next dev` (:3000) and go2rtc (:1984) were listening, and 1.8 GB of 15.7 GB was free.
- **An earlier check, at about 22:30 on 27 Dec** (read-only):
  - The backend (:8000), `next dev` (:3000) and go2rtc (:1984) were listening.
  - The dashboard showed the three APs and the camera online and 2 personnel, and the camera's live view played in SD and HD.
  - 3.3–3.4 GB of 15.7 GB was free.
- **The last full check was at 04:23 on 19 Nov:** all three APs, the camera and both beacons were live, and `next dev` and go2rtc served the dashboard and live video that night. **On 19 Nov the PC was on Wi-Fi only, with Ethernet unplugged. That link runs through the third AP and also carries Firebase.** So don't power that AP off in a test. To stop every AP's reports, use the IoT Transport Stream switch in the Omada controller. The camera's Alarm Server target, the APs' push URL and go2rtc's WebRTC address all name this PC's address, so check the address before anything else.
- **Herman's FYP2 monitoring-session deck** (`D:\DOWNLOAD\Y3S2\FYP\FYP2 Monitoring Session.pptx`, outside the repo): on 20 Nov Claude reviewed its screenshots and blanks in chat. For slide 21's stationary precision, the suggested figures come from the first hour on 147's code (19 Nov, 20:48–21:48, both beacons untouched). Precision here is how tightly a still beacon's fixes cluster around their own centre, not the distance from the true spot.
  - `guard-001`: 0.28 m from the centre on average, 95% within 0.63 m (1,567 fixes).
  - `worker-001`: 0.50 m on average, 95% within 1.29 m (1,549 fixes).
  - The older figure (10 Sep, `docs/evidence/`): 0.52 m on average, 95% within 1.05 m (46 positions).
  - The suggested status is "Measured", because no target was set.
  - The script that computed them was only in that session's scratchpad.
- **The 134 fix plan, in the review's own order and titles** (the order from here follows it):
  1. 135: credentials and quick safety stops (**done**, on `main`).
  2. 136: man-down and collision correctness (**done**, on `main`; live check passed 19 Nov).
  3. 133: Ghost Patrol, plus its prerequisites (**done**, on `main`; live check accepted 29 Dec).
  4. 137: Firebase rules and account controls (FE-02 moved to 145).
  5. 138: reports and the simulator.
  6. 139: positioning robustness and observability (with 127 and 129).
  7. 140: reliability and housekeeping.
  8. 141: documentation pass.

  142 (floors and APs, from Herman's 20 Oct list) came after 136 and is stacked on it. 145 (alerts that stay dismissed) is stacked on 142, and 143 (the Floor Plans tab) on 145. All of these are on `main` now, and so are 147, 147b, 148, 149 and 133.

  **The order from here** (Herman, 29 Dec; 139b was put first that evening):
  1. **139b, the calmer dot,** against the flickering position on the map (see "Prompt 139"). Herman is writing its prompt.
  2. **147c, man-down:** the still beacon that got no red (Open #43).
  3. **151, an AI uniform check on camera frames.** New, not designed yet.
  4. **150, the collision warning,** which comes too late (Open #44).
  5. **137, 144, 138, 140 and 141.**
     - **144 is the movement log.** Its prompt file exists, and it needs a refresh before it runs (Herman, 29 Dec).

  Done from the older order: 147b, 148, 139, 149 and 133. **146 isn't needed,** because the camera's alarms arrive (Open #22). **133a is dropped** (Herman, 29 Dec): it was a fallback for getting the camera's events, and they arrive. 133-prep became the set-up in 133's report.

  The test-feedback clean-up (Open #36) is a short job before any real AI report or the demo.

## Git

- **Branches:**
  - `main` = `origin/main`: **`b5eaea5`** (29 Dec, HANDOFF v16), before this file's v17 commit. That's `a6ee040` (19 Nov: 136, 142, 145 and 143, 40 commits ahead of `2975863`, the v7 docs commit), the two v11 commits (`075e9a6`, `e632d13`), 147's three, 147b's five, 148's twelve, 149's three and 133's eight. All by fast-forward pushes, with no merge commits. Herman reset the local `main` to `origin/main` after each (19 Nov at about 04:09, 22 Nov at 12:33, 27 Dec at 23:13, 29 Dec at 13:52 and 20:38). **The live tree is on `main`.** v17 wasn't pushed when this was written: the push is Herman's (`git push origin main`).
  - `fix/133-ghost-patrol` (`b5eaea5`): pushed with `-u` on 29 Dec at 20:38, level with its GitHub branch and contained in `main`.
  - `fix/149-zone-shapes` (`d4db3d7`): pushed with `-u` on 29 Dec at 13:52, level with its GitHub branch and contained in `main`.
  - `fix/148-dashboard-editor` (`fde2ec5`): pushed with `-u` on 27 Dec, level with its GitHub branch and contained in `main`.
  - `fix/147b-man-down-moves` (`b623aa5`) and `fix/147-man-down-still` (`2a627af`): pushed with `-u` on 22 Nov, level with their GitHub branches and contained in `main`.
  - `fix/136-man-down-collision` (`3ab8adc`): local only, fully contained in `main`. Its upstream is `origin/main`, so git reports it as behind.
  - `fix/142-floors-aps` (`9f28798`), `fix/145-alerts-stay-dismissed` (`a1121ea`) and `fix/143-floor-plans-tab` (`a6ee040`): each level with its GitHub branch and contained in `main`.
  - **The merges of 136, 142, 145, 143, 147, 147b, 148, 149 and 133 are done.** Treat the merge and push steps at the end of their reports as history. New work starts from `main`.
  - Gone: `review/134` (with the Intern laptop) and `fix/135-credentials-safety-stops` (locally and on GitHub). Someone deleted `claude/repo-review-r1fviz` on GitHub on 7 Oct, after its merge (`ef1a1d3`); all its commits are on `main`. This clone's `origin/claude/repo-review-r1fviz` (from a 22 Sep fetch) is the last ref with that name: **keep it** (Herman, 18 Nov). Never run `git fetch --prune` or `git remote prune origin`; a plain fetch keeps it.
- **Fetching and pushing:** use `GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never git fetch|push origin …`. A plain fetch can hang on a credential prompt.
- **Commits since v7** (all on `main`):

  | Commit | What |
  |---|---|
  | `73f131a` | **136**, COR-02: the Kalman filter can no longer lock onto an old position |
  | `ce2e719` | **136**, COR-04: collisions only between fresh records on the same floor |
  | `ef8ffcb` | **136**, COR-03: an amber `possible_man_down` for stillness seen by only one or two APs |
  | `bcff733` | **136**, CON-03: the signal-loss sweep decides under `pipeline_lock` |
  | `d64c72d` | **136**, REL-01: an AP outage no longer raises signal-loss man-downs for everyone |
  | `a971584` | **136**, COR-06: a restart doesn't repeat an alert already raised for the same episode |
  | `3ab8adc` | **136**, frontend: amber alerts for `possible_man_down` and `positioning_offline` |
  | `4bcf64c` | **142** D1: several floors can be active at once, each AP on only one of them |
  | `1672cdb` | **142**, frontend: several active floors on the dashboard and the Floor Plans tab |
  | `337ea17` | **142**, frontend: AP icons coloured by status |
  | `2cd4b54` | **142** D3: a calibration's points are kept, and zones stay where they're drawn |
  | `b0ff930` | **142**, frontend: Recalibrate starts from the last calibration |
  | `258a47f` | **142** D4: removing an AP doesn't answer 500 once the AP is gone |
  | `0f64f00` | **142**, frontend: a failed remove checks whether the item is gone |
  | `e9d824a` | **142**, frontend: the dashboard map measures itself once a floor arrives |
  | `5f70fb7` (Herman, 14 Nov, "stuck AUTHENTICATING screen") | Frontend: a stuck AUTHENTICATING screen reloads once, then says why (7 files, including the new `frontend/utils/authCheck.ts`) |
  | `5bb495f` (Herman, 14 Nov, "Handoff file") | HANDOFF v8 |
  | `9f28798` (16 Nov) | **142**, frontend: camera icons coloured by status, like the APs |
  | `d070aa7` | **145** D1: an admin can acknowledge an alert, closing its pop-up for everyone |
  | `80f5703` | **145** D3: a restart doesn't repeat a stillness alert for someone who hasn't moved |
  | `794261a` | **145**, frontend: critical pop-ups stay dismissed once an admin closes them |
  | `a886862` | **145** D3: a change of strongest AP counts only once it has held 30 s, and the restart check looks back 12 hours |
  | `1c5f206` | **145** D3: the AP-change hold defaults to 120 s, and a third AP no longer restarts it |
  | `a1121ea` | HANDOFF v9 |
  | `57ba273` | **143** D2: cameras store which way they face, `facing_deg` and `fov_deg` |
  | `e862380` | **143** D4: an AP's heartbeat carries its IP |
  | `a7243ad` | **143**, frontend D1: placement guides in Manage Devices |
  | `90fba67` | **143**, frontend D2: each camera shows which way it faces |
  | `e0b16fd` | **143**, frontend D3: Deactivate is red |
  | `941b6d8` | **143**, frontend D4: a device placed from the online list is named by its IP |
  | `97863ba` | **143**, frontend D5: Safety Settings never saves numbers it didn't load |
  | `915f170` | **143**, frontend: Add AP and Add CCTV start from an empty form |
  | `a8486e8` | **143**, frontend: the walls' room shows its size in metres (superseded by `4380058`) |
  | `d1da85c` | **143**, frontend: a dragged device's name and status are hidden |
  | `e0d5fec` | **143**, frontend: a default cone for a camera with no facing |
  | `4380058` | **143**, frontend: the room's outline can have any number of corners |
  | `102e60e` | **143**, frontend: the default camera cone is clearly visible |
  | `ffd6a7d` | HANDOFF v10 |
  | `f12b968` | `SYSTEM_OVERVIEW.md` brought up to date with the code |
  | `a6ee040` | HANDOFF.md names floors and APs in plain words |
  | `075e9a6` | HANDOFF v11, committed straight onto `main` at Herman's word, as the v7 docs were |
  | `e632d13` | HANDOFF v11's follow-up: the order after Prompt 148, and where the stillness replay is kept |
  | `e3f9256` | **147** D1–D3: a move needs three exact fixes in a row (7 files: the rule, the setting, the new suite, three changed suites and the harness README) |
  | `a635117` | **147**: `SYSTEM_OVERVIEW.md`, a move needs three fixes in a row |
  | `2a627af` | HANDOFF v12: 147 on hold after L1.3 failed; the sweep's F5t60, chosen for Prompt 147b; man-down at 60 |
  | `9788ddf` | **147b** D1–D5: a move is 3 of the last 5 exact fixes, and the anchor settles (5 files: the rule, the settings, the new suite, 147's suite and the harness README) |
  | `2013683` | **147b**: `SYSTEM_OVERVIEW.md`, a move is 3 of the last 5 fixes and the anchor settles |
  | `b5f100d` (21 Nov) | Frontend: the Patrol Reports route map at the dashboard's size (`patrol-reports/page.tsx`, `globals.css`) |
  | `3235c32` (21 Nov) | `SYSTEM_OVERVIEW.md`, the Patrol Reports map at the dashboard's size |
  | `b623aa5` | HANDOFF v13: 147b accepted after V5; the sweep, the side-by-side test and the reruns; its known limits; the next steps |
  | `c2d2fab` | **148** D1: the beacon tooltip follows the live positions |
  | `916e612` | **148** D2: alerts newest first, with a date filter |
  | `2f734ad` | **148** D3: right-click or Esc cancels placing a device |
  | `b8cbc2e` | **148** D4: the dashboard remembers its building and floor |
  | `a534a1f` | **148** D5: recalibrating keeps the scale unless something changed |
  | `b0fa135` | **148** D6: the zone editor says a zone is saved as a rectangle |
  | `42d7bf0` | **148** D7: the camera's live view fills its box |
  | `0727945` | **148** D8: alert times show in local time |
  | `eebefc0` | **148**: report times in local time |
  | `0e91e85` | **148**: the Alerts page opens the alert a link names |
  | `aabe57e` (27 Dec) | **148** D7: no black line at the live view's edge |
  | `fde2ec5` | HANDOFF v14: 148 done after V5; 147 and 147b on `main` |
  | `44d3fe5` (29 Dec) | **149**: zones keep the shape drawn |
  | `3fefc1b` (29 Dec) | **149**: where zones overlap, the smallest wins |
  | `d4db3d7` | HANDOFF v15: 149 done after its live check; 139's results; the new order |
  | `38f3e13` (29 Dec) | **133**: the patrol tracker publishes its visits |
  | `a43cfe3` | **133**: a patrol log can take the camera's verdict |
  | `6fae38b` | **133**: Ghost Patrol checks visits against the camera |
  | `a48ca2d` | **133**, frontend: Patrol Reports show what the camera saw |
  | `91eba52` | **133**, harness: checks for Ghost Patrol |
  | `a01787a` | **133**, docs: Ghost Patrol as built |
  | `dd00515` | **133**: a person counts as in view for 30 s around each camera event |
  | `b5eaea5` | HANDOFF v16: 133 done after its live check; the rejected option; 133a dropped |
  | the next commit | HANDOFF v17 (this file): 139b goes first, and what its prompt should know; 133 pushed |

## Prompt 133: Ghost Patrol (28–29 Dec; done)

**Built and tested in a clone on 28 Dec, applied by Herman on 29 Dec, live check accepted the same day.** Backend, frontend, harness and docs. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\133\report.md`. How it works in detail: `SYSTEM_OVERVIEW.md` §3.3.

- **What it does:** it raises `ghost_patrol` when a guard's beacon is at a checkpoint but the linked camera sees no person.
  - `ghost_patrol_service.py` looks every 5 s, beside the patrol tracker and outside `pipeline_lock`. It adds up the time at the checkpoint with no `PEOPLE` event within 30 s before or after. At 30 s for one guard, checkpoint and cycle it raises one alert, also while the beacon is still lying there.
  - A camera it can't trust never raises an alert: none linked, offline, no alarm for 24 h, human detection off, or the backend just started. The visit then says "Not checked".
  - Patrol Reports has a Camera column: "Seen", "Not seen (8 s)" or "Not checked".
  - **The one-alert-per-cycle limit** (COR-12's second half, Open #5) is in this service, not in `verify_multimodal()`.
- **The 30 s pad** (`GHOST_PATROL_PAD_S`; Herman, 29 Dec). A person counts as in view for 30 s before and after each `PEOPLE` event. It was built as 10 s.
  - **Why:** the camera goes quiet while a person stands still. In L0's second run the gaps between people events were 51 s and 55 s, and in L1 up to 42 s. 10 s either side bridges a gap of 20 s, and 30 s bridges 60 s.
  - **What it costs:** the alert for a beacon left behind comes later. In the live check it came 97 s (L2) and 106 s (L5) after the last people event.
  - It ran from `backend/.env` during the live check, from 14:49. Since `dd00515` it's the default in the code, so the line in `.env` can go.

**The live check (29 Dec, 14:32 to 16:26).** One guard beacon, one checkpoint on the route (the EAP770) and one camera, with a 10-minute patrol cycle. Claude read every step from the backend log; what Herman saw on the pages is marked.

| Step | Ran? | Result |
|---|---|---|
| L0, what the camera reports | twice | First run (14:32): no people event in the whole minute standing still. Second run (14:43): gaps of 51 and 55 s, so the pad went from 10 to 30 s |
| L1, a real visit | twice | **First try (15:04): a false alert,** see below. **Second try (15:17:59 to 15:19:50): passed.** 11 people events, 0 s unseen, no alert, and Patrol Reports shows "Seen" (Herman) |
| L2, a beacon left behind | yes | **Passed.** Alert at 15:21:21. Somebody walked past meanwhile |
| L3, left over the end of the cycle | yes | **Passed.** One more alert in the next cycle, at 15:22:02 |
| L4, no camera | yes, by unplugging it | **Passed, in the log only:** `camera_offline`, 0 s unseen. That there was no alert proves little, because that cycle already had its alert |
| L5, somebody comes back into view | three times | First try (15:33) doesn't count, and the second (15:37) showed only that the count pauses. **Third (16:13): passed.** Alert at 16:16:22, about 1.5 minutes later than without the return |
| L6, tidy up | yes | Alerts resolved, patrol off (Herman) |

**What didn't run, or wasn't confirmed:**
1. **L5 with another person.** Herman walked back into view instead. The camera can't tell who it sees, so SKYE's part is the same.
2. **"Not checked" on the Patrol Reports page.** The log has the verdict for L4. The page's words are checked only by `f133_camera_column_check.ts`.
3. **L4 by unlinking the camera** (Covers Checkpoint set to None), the plan's alternative to unplugging it. Only the harness checks it.
4. **The 5-minute pause before L2 and L3.** They ran straight after L1.
5. **L6's last line,** whether the camera is still linked to its checkpoint. Look at it before patrol is turned on again.
6. **A rerun on `dd00515`.** It only makes the value used in the live check the default, which the harness checks (#18 in `f133_ghost_patrol_inprocess.py`).

Only the harness has tried two cameras on one checkpoint. The live route had one checkpoint and one guard.

**The false alert (15:04:27), and its cause: the camera's detection area, not SKYE's rule.**
- Herman stood at the checkpoint with the beacon from 15:03:40 to 15:05. The position was right, 0.1 to 0.4 m from the checkpoint.
- The camera had been moved at about 14:49, and its detection area hadn't been redrawn. From 14:45:18 until the area was redrawn at about 15:09 it sent **no people event at all,** though it reported movement as big as a person at least 21 times. In about a minute after the redraw it sent 9. Herman also thought they had stood outside the area. That is why the area is taken as the cause; the camera itself doesn't say.
- SKYE couldn't tell: the camera was online, its alarms arrived, and its human detection didn't show as off.
- **To prevent it:** after the camera is moved or has lost power, redraw and save the area on its own page, then stand at the checkpoint and look for `People` rows in the dashboard's camera panel. `SYSTEM_OVERVIEW.md` §4.8 has that check too.
- **The day's other eight alerts:**
  - 15:21:21, 15:22:02, 15:42:28, 16:16:22 and 16:24:26 were right: the beacon lay alone.
  - 15:34:13 (L5's first try) came too early. The beacon had been alone for about 35 s, and the camera recognised nobody from 15:25:21 to 15:39:39. Whether that was the power cut or Herman standing outside the area isn't settled.
  - 14:31:52 and 14:39:46 came during the set-up and L0, still with the 10 s pad. Where Herman stood then wasn't noted, so they count neither way.

**Rejected option: "Not checked" when the camera sees movement but recognises nobody** (Herman, 29 Dec).
- **The idea:** time within 30 s of a `MOTION` box at least half the picture's height, with no `PEOPLE` event near it, counts as neither seen nor unseen. It would have stopped the false alert.
- **Why it's out: it holds back real alerts.** With the day's log replayed through it, the false alert went, but three of the five right ones didn't come before the cycle ended or the beacon was picked up (15:21, 15:22 and 16:24), because something big moved nearby. The 15:34 alert came about a minute later. Checking the camera after moving it prevents the same false alert at no cost.
- An earlier version, "stop trusting the camera after three such movements until it recognises someone", was dropped before that: in the older logs it would have lasted up to 135 minutes.
- **Kept, not in the repo** (`skye-scratch\133\`): `133b-2-rule.mbox` is the finished commit (31 suites and `tsc` passed; it applies on `dd00515`), `tools\live_replay.py` is the replay, and `results\live\` has the log and the results (private). The table is in `report.md`.

- **Known limits:**
  - The camera sees a person, not which one, so anybody in its area pauses the count.
  - A person who bends down or sits may not be recognised.
  - A beacon lying at the checkpoint counts as there only about two thirds of the time, because its position drifts in and out of the 1.0 m radius. So an alert can take longer than the settings suggest.
  - When a cycle ends in between, two alerts can come close together (41 s apart in L2 and L3).
- **To use it:** patrol on with a route, a camera with Covers Checkpoint set to a checkpoint on it, and the detection area as wide as the view allows, up to about 4 m around the AP.
- **Tests (29 Dec, on the seven commits):** 31 in-process suites, 340 checks; the five Node checks 10, 22, 20, 24 and 8; `tsc` exit 0 on the first six (the seventh changes no frontend file); `selftest.py` PASS on the first six and again with the rejected commit on top; `commit_scan.py` found nothing real.

## Prompt 149: zones keep the shape drawn, and the smallest wins (28–29 Dec; done)

**Built and reviewed in a clone on 28 Dec, applied by Herman on 29 Dec, live check accepted the same day.** Backend, frontend, harness and `SYSTEM_OVERVIEW.md`. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\149\report.md`.

- **The shapes** (`44d3fe5`, 18 files; closes Open #33):
  - A zone stores the corners drawn (`points`, in metres, 3 to 200 of them) and the box round them. A position gets the zone's name only inside the outline, edges included. Both maps draw the outline, with the name inside it.
  - A recalibration moves the corners with the box. Crossing lines follow the even-odd rule, in positioning as on both maps. Corners all on one line (within 5 cm) are refused, in the editor and by the API (422).
  - Zones from before 149, and AI-detected ones, have no `points`. They stay rectangles, stored with the same fields as before.
- **Overlapping zones** (`3fefc1b`, 10 files; Herman's decision, 28 Dec): the smallest zone by area names a position and is drawn on top. Areas within 0.01 m² count as equal: the zone created first wins, then the lower ID. One place decides it: `ZoneRepository.get_all()` lists zones smallest first, and the maps draw that list in reverse.
- **The live check** (29 Dec, 12:47–13:06, run by a separate session in Herman's browser and accepted by Herman; the backend log agrees and has no errors):
  - Steps 2 to 9 passed: an L, corners on one line, crossing lines, a zone in the notch, overlaps, recalibrating and back, AI Detect, and the dashboard.
  - Step 10 passed on the live floor, with `worker-001` lying still and its tooltip read every 2 s: in an L's notch `unknown`, 67 of 67; the same place with a zone round the whole room, that zone's name, 61 of 62 (one read caught no tooltip); in the arm of a second L inside that zone, the L's name, 63 of 63.
  - Step 11: the nine test zones were deleted at 13:10.
- **Two gaps, accepted by Herman:**
  1. **No zone from before 149 was looked at live (step 1).** The old test zone had been deleted a few minutes earlier. An AI-detected zone is stored the same way and was right after reopening, and `f149_zone_shape_inprocess.py` checks an old zone.
  2. **Nobody walked (step 10).** The check proves the names, not how they change while someone moves. 149 didn't change how positions are worked out.
- **Tests (29 Dec, on both commits):** `selftest.py` PASS; 30 in-process suites, 297 checks; the four Node checks 22, 20, 24 and 8; `tsc` exit 0; `commit_scan.py` found nothing real.
- **Worth knowing:**
  - Saving or deleting any zone, even on an inactive floor, clears the position smoothing on every floor. Don't do it during a recording.
  - The dashboard loads zones once: reload it after changing zones or recalibrating.
  - A backend from before 149 leaves out zones drawn since, until they're redrawn.
  - More than 200 corners gives only "Failed to save zone". A small zone on top can cover the ✕ of a bigger one; the table under the map still deletes it.

## Prompt 139: positioning, record and compare (28–29 Dec; done, no code changed)

**Herman recorded nine taped spots and several walks on the evening of 28 Dec, and every candidate was replayed through `main`'s own code.** STOP 2 was accepted that evening. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\139\report.md`. That folder holds real positions, so it stays out of the repo.

- **Herman's choice for 139b: the split, with the last 3 reports and the calmer filter** (S with B3 + K in the report). **It's next.** Herman is writing its prompt; nothing is built, and nothing should be before it arrives.
  - **The dot:** the middle one of each AP's last 3 reports, and a Kalman filter with process noise 0.1 instead of 0.5. It goes only into `pixel_x` and `pixel_y`, which the map already draws from.
  - **Safety stays as it is:** man-down and patrol read `x` and `y`, and collision reads the predicted position. None of them changes.
  - **Why the split:** without it, every candidate that calms the dot makes man-down worse on at least one old guard case, and almost all make the collision warning later.
  - **The files** are listed in the report under "What 139b would change". **One of them can be left out:** `PatrolRouteOverlay.tsx`. Both pages that use it pass it no live positions (`positions={[]}`), so its live dot is never drawn.
  - **The code it touches is nearly the same as when it was tested:** in the positioning files, only 149's zone lookup has changed since.
  - **Read against `main` on 29 Dec, for the prompt:**
    1. **Simulated people** come in through `/telemetry`, with one reading per AP and no last 3 reports. Whether their dots stay as they are is open. Claude suggests yes, because the calmer dot was only tested on real beacons.
    2. **With only 1 or 2 APs** the dot goes onto the strongest AP after the 10 s hold. 139b doesn't change that. If that is part of the flicker, it needs its own item.
    3. **The tooltip's metres and zone name** still come from `x` and `y`. Near a zone's edge the dot and the name can disagree for a moment. In the replay the two positions were 0.25 m apart in the middle and 0.97 m at 95% while still, and 0.49 m and 2.06 m while walking.
    4. **Ghost Patrol** (133) gets its visits from the patrol tracker, which reads `x` and `y`, so it stays as it is too.

  | A still beacon, per 10 minutes | Today | 139b |
  |---|---|---|
  | Jumps of 1 m or more, the recording | 17.4 | 0.8 |
  | Jumps of 1 m or more, the night of 28–29 Dec | 46.3 | 9.9 |
  | Jumps of 2 m or more, the recording | 0.9 | 0.0 |
  | Jumps of 2 m or more, the night | 3.0 | 0.2 |

  - **What it costs:** on straight walks the dot is 2.7 s behind instead of 1.3 s. It doesn't get more accurate.
  - **What to expect live:** the flicker drops a lot but doesn't go away. At a weak spot like the one of the night, about one jump of 1 m or more a minute is left.
- **Accuracy today:** at the taped spots 1.3 m off in the middle and 2.9 m at 95%; walking, 1.9 m on average. The error comes from the radio, and no smoothing removes it.
- **Calibration and a trained signal map don't help.** At spots they hadn't seen, today's formula was 1.3 m off, the best signal map 1.5 m and the best fitted calibration 1.7 m.
- **Checkpoints** (for the radius, Open #11):
  - Today's 1.0 m saw 30 of 36 visits, split 13 of them, and counted 12% of the chances wrongly. 1.5 m for at least 10 s saw 28, split none, and counted 8% wrongly.
  - A guard right beside the EAP770 but turned away from it is mostly missed: 1 of 6 with today's rule. The AP's own signal does no better than the position.
  - These are only 6 real stands, so record more visits before changing the radius.
- **Man-down:** the night that passed and the afternoon that failed are in Open #43. **The collision warning** is late with today's code already (Open #44).
- **The floor plan was corrected on 28 Dec,** just before the recording (see "Where things stand").
- **Replaying:** `139\tools\engine.py` runs a log through the real solver, filter and man-down rule. For the night, use the live positions, not the replay: it matched 98.7% of them, just under its 99% limit, and adds a red that never came.

## Prompt 148: dashboard and editor fixes (22 Nov–27 Dec; done)

**Built on 22 Nov from `main` (`b623aa5`), copied into the live tree at Herman's word (14:12:07, then 17:14:46 for the two additions), V5 confirmed by Herman on 27 Dec.** Frontend and `tools/harness/` only: no backend file, no `frontend/package*.json`. Pushed on 27 Dec and on `main`. Report: `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\148\report.md`.

- **What it does** (one commit each; the pure logic is in new modules under `frontend/utils/`):
  - **D1** (`c2d2fab`, `FloorMap.tsx`, `types/position.ts`, `utils/workerHover.ts`): the dashboard map's beacon tooltip is worked out again on every positions snapshot, with the cursor still. The ± radius follows new fixes, a beacon that moves away drops out, one that moves under the cursor is added, and the approximate line says "1 AP" or "2 APs" from `heard_by` (was "single AP").
  - **D2** (`916e612`, Alerts page, `AlertList.tsx`, `utils/alertOrder.ts`): alerts newest first everywhere, with a Newest/Oldest first button on the Alerts page and a date filter (All dates, Today, Last 7 days, On a date). The tab counts follow the date filter only. Nothing is remembered on reload.
  - **D3** (`2f734ad`, `APCCTVEditor.tsx`): while placing a device, a right-click or Esc cancels placing, and Esc closes the place dialog as Cancel does. Walls step 1 and Manage Zones keep the right-click that closes an outline.
  - **D4** (`b8cbc2e`, `FloorMapArea.tsx`, `utils/dashboardFloor.ts`): the dashboard remembers the chosen building and floor in localStorage (`skye-dashboard-floor`), written only when one is picked. An inactive remembered floor falls back to the first active one and shows again once reactivated. Closes Open #34.
  - **D5** (`a534a1f`, `CalibrationTool.tsx`, `utils/calibrationScale.ts`): saving the stored or suggested distance untouched keeps px/m exactly, on any floor, after Reset Points too; a moved point or an edited distance recomputes, rounded to 0.01 as before. A distance is shown to the centimetre, and the toast shows px/m to 2 decimals. Closes Open #35.
  - **D6** (`b0fa135`, `ZoneEditor.tsx`, `PolygonDraft.tsx`): the zone editor's hint and New Zone form said a zone is saved as the rectangle around the corners placed. 149 made zones keep their shape and took that wording out.
  - **D7** (`42d7bf0`, then `aabe57e` on 27 Dec; `CameraLiveView.tsx`, `utils/liveViewShape.ts`): the live view's box takes the stream's own shape once the video reports its size (16:9 until then), and the video covers it. Since `aabe57e` the border is drawn on top and the video reaches 1 px under it on every side. That hides a painted edge that falls up to a device pixel short (a black row at the bottom in SD at 125% zoom, found in Claude's recheck on 27 Dec). It crops about 1 px top and bottom and about 2 px each side.
  - **D8** (`0727945`, `CriticalAlertBanner.tsx`, `AlertCard.tsx`, `FeedbackForm.tsx`, `utils/alertTime.ts`): alert times in the browser's local time and format (12-hour on this laptop), in the banner, the card and the detail, with the stored UTC string on hover. The banner no longer says "UTC".
  - **Additions** (Herman, 22 Nov evening): `eebefc0`, report times (`reports/page.tsx`, `ReportCard.tsx`) in local time like D8; `0e91e85`, the Alerts page opens the alert a link names (`?id=`, as the dashboard's Active Alerts sends): it selects it on its tab once the list has loaded, does nothing for an unknown id, and acts on each id once (`utils/alertLink.ts`, `alertsLoaded` in the store, a `Suspense` wrapper).
- **Herman's decisions:**
  - **22 Nov, before building:** D5 keeps px/m for an untouched distance on any floor, after Reset Points too; D8 uses the browser's own time format.
  - **22 Nov evening:** keep the four choices as built: a remembered building with no active floor is restored and shows "No Active Floor Plan" (D4); Last 7 days is today and the 6 days before in local dates, and an unreadable time is last and passes only All dates (D2); a distance is shown to the centimetre and the toast to 2 decimals (D5); Esc leaves the Rename AP and Edit camera dialogs alone (D3). Then the two additions.
  - **27 Dec:** V5 confirmed; the camera fix committed as `aabe57e`; HANDOFF v14 on the same branch; both pushed that night.
- **Validation:**
  - **V1, the Node check** (`tools/harness/f148_dashboard_check.ts`): **20 passed** (16 at D8, 20 with the additions). On `b623aa5` Node stops with `ERR_MODULE_NOT_FOUND`.
  - **V2:** `tsc --noEmit --incremental false` exit 0 on every stage, on the final tree of 22 Nov and on `aabe57e`'s change (27 Dec); a negative control proved the runner. 143's Node check: 22 passed.
  - **V3:** `commit_scan.py` over every stage diff, staged diff and message: no real value, name, MAC or address; only the placeholder MACs in the Node check's made-up `heard_by`.
  - **V4:** each copy byte-identical by `cmp` (21, then 25 files); the backend didn't reload; `next dev` compiled the changed routes.
  - **V5, the live check (Herman):** L0–L9 passed (the backup floor's APs removed in L4.1, Open #32). L7 first passed on Herman's word; Claude's recheck in Herman's Chrome on 27 Dec found the black row, fixed by `aabe57e` and checked clean in SD and HD at 100%, 125% and 150% (CSS zoom, each edge scanned pixel by pixel), and by Herman at 80% real browser zoom.
  - **The test counts then (27 Dec, on `aabe57e`):** `selftest.py` PASS; the 28 in-process suites, 249 checks, all passed; the Node checks `f148_dashboard_check.ts` 20 passed and `f143_wall_guides_check.ts` 22 passed; `tsc` exit 0. See "Test harness".
  - **The camera's stream sizes** (L7, the browser's `videoWidth` × `videoHeight` on this PC's camera): **HD 2688×1520, SD 848×480**, the same as the 5 Oct camera's.
- **Left as it was** (Open #42): `patrolLogService.ts:19`; the safety-event picker's UTC dates (with 138); no scroll to an alert a link selects.

## Prompt 147b: a move is 3 of the last 5 fixes, and the anchor settles (20–22 Nov; accepted)

**Accepted by Herman on 22 Nov, after its live check.** Built on 20 Nov, it implements F5t60, the rule Herman chose from 147's sweep that day (see "Prompt 147"). Pushed on 22 Nov and on `main` since then.

- **What it does** (`backend/services/safety_service.py`, `backend/config/settings.py`; `SYSTEM_OVERVIEW.md` §3.2, §7, §9 and §10 describe it):
  - **The move test:** an exact fix counts towards a move when it's 2 m (the epsilon) or more from the anchor. A move counts when the latest exact fix is away and so are 3 of the last 5 (`_completes_move()`, `safety_service.py:230`). Right after a seed, 3 of 3 or 3 of 4 is enough.
  - **The anchor:** a move re-anchors at its completing fix. That anchor stays frozen for 60 s. Then it settles to the median, x and y separately, of every exact fix since the seed, updated at each fix until the next move (`_settle_anchor()`, `:255`; `_median()`, `:247`). Cold starts and the approximate-to-exact re-seed settle the same way.
  - **The state:** `_AnchorFixes` (`:66`), one per person in `_anchor_fixes` (`:97`), seeded wherever the exact anchor is (`_seed_anchor_fixes()`, `:214`). It holds:
    - the seed time;
    - the move window: up to 5 positions, the seeding fix left out;
    - the x and y of every exact fix since the seed, in sorted lists.
    
    `_move_count` is gone.
  - **The same rule everywhere,** in `check_man_down()` and `_check_upgrade()`.
    - A counted move restarts the clock, clears the one-alert latch and marks the person as seen moving, so 145's restart check follows the rule too.
    - Settling moves only x and y: the clock, the latch and "seen moving" stay.
    - The one- and two-AP path (`_check_approximate()`) is unchanged.
  - **The settings** (`settings.py:37-39`):
    - `MAN_DOWN_MOVE_CONFIRM_FIXES` (3, now "3 of the window"), `MAN_DOWN_MOVE_WINDOW_FIXES` (5) and `MAN_DOWN_ANCHOR_SETTLE_S` (60).
    - `_move_fixes()` (`:123`) and `_positive_seconds()` (`:108`) stop startup with one sentence on a bad value.
    - None is in the live `.env`, so the defaults apply. A change needs a restart (Open #8).
  - **No limit on the median's list** (Herman, 20 Nov).
    - Someone lying still adds about 1,800 fixes an hour, about 0.1 MB.
    - The sorted lists cost about 0.05 ms per fix after an hour, and 1.2 ms after 24 hours (measured).
    - The sweep's `F5t60c1800` (the last 1,800 fixes) gives the same results on every logged case. That's a note for Prompt 140 (Open #39).
  - **No new log line:** a counted move, a settling or a red logs nothing. To see them, replay the `[MEMBERSHIP-128]` lines (below).
- **Tests (V1–V4, 20 Nov):**
  - **The new suite:** `f147b_move_window_inprocess.py` passes 10/10. On 147's tip it fails 8, both walk checks among them, with reds at 62 s and 182 s mid-walk.
  - **147's suite:** `f147_move_confirm_inprocess.py` keeps its 10 checks. #1, #3 and #8 changed for the new rule (147b's report, "D8").
  - **Everything else:** all 28 in-process suites passed (249 checks), and so did `selftest.py`, `run_smoke.py` (46/46), `vigi_131_test.py` (34/34) and the Node check (22).
  - **V3:** over every logged case of 147's sweep, the real code equals F5t60 move for move:
    - no red while walking, with longest gaps of 42 s and 44 s;
    - still-hour reds at 60.0–60.8 minutes;
    - no 23:33:04 red, and no 10:22:16 move.
- **The live check (V5), 20 Nov 23:04 to 22 Nov.** Herman ran it. Claude checked it against the logs by replaying them through 147b's real code (a `git archive` of `2013683`), which matched every live red checked, to the second.
  - **L1 (1-minute timer) passed.** Each red came 61–62 s after the put-down's last counted move. The 3-minute walk got no red, with moves at most 36 s apart.
  - **L2 ran at 1 minute, not 3,** on 20 Nov: the 3 was saved only after the walk. Its walk got no red (moves at most 37 s apart). Its 90 s rest got the 1-minute red, as Herman expected.
  - **L3 (60 minutes): the worker passed and the guard failed.**
    - `worker-001`'s red came at 00:26:51, 60.0 minutes after its carry.
    - `guard-001` lay a few metres from every AP. By 00:45 it had got 12 noise-made moves, in three bursts, and no red.
    - **That was STOP 3** (21 Nov, 00:50): nothing pushed, and v13 not written. At about 02:15 Herman ruled out a 147c and had the beacons tested instead.
  - **L2's redo (22 Nov, morning) passed.** Only the worker was used, with the guard off and a 3-minute timer.
    - **The rest ran about 7 minutes, not 90 s.** The put-down was at 10:06:21 and the walk began at about 10:13:07. Measured from the last counted move (10:07:05), that's about 6 minutes.
    - So the 10:10:05 red Herman saw is right for that rest: 180 s after the last counted move. The log shows the worker didn't leave until about 10:13:07.
    - **The walk:** the rest ended on a settled anchor (in place 387 s). The walk went end to end through the spot where the beacon had lain. Its fixes came back within 2 m of the anchor twice, so its first move counted 24 s after it began.
    - No red while walking, and the longest gap between counted moves was 60 s.
    - The red after the 10:18:58 put-down came at 10:21:58, 180 s later (Herman's 10:22).
    - **Herman accepted L2 on what ran, and won't rerun the 90 s rest:**
      - a red needs 3 minutes since the last counted move;
      - suite check 5 covers it;
      - every carry from a settled anchor in the 20–21 Nov logs counted 2–6 s after its first fix 2 m out.
- **What L3's guard failure turned out to be** (21–22 Nov; `skye-scratch\147b\side-by-side\` and `worker-far-spot\`). AP A and AP B are the two EAP660 HD, and C is the EAP770.
  - **The side-by-side test** (21 Nov, 13:17–13:56 by the log): the two beacons touching at the guard's L3 spot, then swapped.
    - The guard was the noisier beacon both ways: 32.6 and 17.4 steps of 2 m or more per 10 minutes, against the worker's 5.9 and 0.8.
    - It arrived 2–8 dB weaker at A and B.
  - **Transmit power and battery:**
    - In V5's L3 the guard was at +4 dBm and the worker at 0 dBm (Herman). He set the guard to 0 dBm at about 01:15 on 21 Nov, and the log shows a 4 dB step then.
    - The guard's battery read 62–65 in the 13–18 Nov raw dumps, against the worker's 90–93. Herman charged it on 21 Nov.
    - The log has no transmit-power field, and the battery only while the raw dump is on.
  - **The overnight replay:** with the powers matched, the guard was no calmer at that spot.
    - In the quiet night (02:20–11:02), 147b counted 7.4 noise moves an hour. It gave reds only when the guard happened to stay quiet for an hour.
    - The worker lay beside the EAP770, and in 13.8 hours 147b counted only 2 moves for it, both from one blockage (Open #39).
  - **The worker at the guard's spot** (21 Nov, evening, 60 minutes): laid where the guard had lain for L3, **it passed live.**
    - Its replayed red came at 19:06:15, 60.1 minutes after the 18:06:10 put-down, with no counted move. Herman's dashboard showed it about 2 minutes after the guard's red.
    - **147 as built would have failed it:** 10 counted moves, and no red by 19:09.
    - **The guard hadn't been switched off, as planned.** It lay beside the worker, where the worker had lain before they traded places. It got its own red at 19:04:42, 60.1 minutes after its put-down there, with no counted move; that red's time is in the replay and on Herman's dashboard.
    - Whichever beacon lay in the guard's old place read about 6 dB weaker at AP A (about −54 to −55 dBm, against −48 to −49) and was the noisier of the two. In each place the guard was still the noisier one.
  - **Herman's reading (22 Nov): L3's failure was the weaker guard beacon in a place about 6 dB weaker at AP A.**
    - One point fits less cleanly. In the side-by-side the guard arrived weaker at A in both arrangements; in the evening the A level went with the place.
    - The evidence is one floor, one guard unit and short windows.
- **The offline sweep after STOP 3** (`skye-scratch\147b\sweep2\`, 21 Nov): V5's log and every case of 147's sweep, replayed through 147 as built, 147b as built and a grid of candidates. The real builds were checked against the engine and an independent model.
  - **No candidate passes everything.**
    - 4 of 6, 5 of 8, and an epsilon of 2.5 m or 3 m give the guard's L3 hour its red. But each gets a red mid-walk in 147's 14:39 walk.
    - Re-anchoring at the median of the away fixes doesn't stop the bursts.
    - 147 as built gets no L3 red either, so this isn't a 147b regression.
  - **Two two-phase rules** (147b's rule while the anchor is frozen, stricter once it has settled) met the three criteria:
    - **F5t60s25:** a settled anchor needs 3 of 5 at 2.5 m;
    - **F5t60k46:** a settled anchor needs 4 of the last 6.
    
    Neither counts V5's L1.1 carry (Open #39), so a latched red would stay latched.
  - **The overnight stays** (`side-by-side\`):
    - In the guard's quiet night, F5t60s25 counted no move at all; 147 as built counted 30, 147b 64 and F5t60k46 25.
    - F5t60s25 did count 35 between 01:32 and 02:15, while Herman was still up.
  - **Herman (22 Nov): F5t60s25 is kept as a candidate, and F5t60k46 is out.**
- **Known limits** (open threads in Open #39):
  1. **A move re-anchors at an outlying fix,** turning one noise burst into 4–6 moves (sweep2's trace).
     - A burst starts from a settled anchor, and its first move re-anchors 2.4–2.6 m from the beacon's real spot.
     - That anchor is frozen for 60 s, so ordinary noise is 2 m from it, and the anchor ping-pongs.
     - Re-anchoring at the away fixes' median doesn't help.
  2. **An 8 s blockage gave a still beacon 2 counted moves.** The worker lay beside the EAP770 at 12:28 on 21 Nov when, for 8 s, its EAP770 reading fell from about −35 to −70 dBm.
  3. **L1.1's carry showed as 2.3 m.** Herman made it about 5 m. In the computed fixes it was 2.3 m out at most (three fixes at 2.1–2.3 m), then back within a metre of its start. 147b counted it; the two-phase rules don't.
  4. **The redo's walk had a 60 s gap between counted moves,** while walking: its fixes kept landing within 2 m of the last anchor.
     - That's a 1-minute timer's whole budget, against 36–37 s in V5's walks.
     - **So demos should use a 3-minute timer, not 1.**
  5. **The info slot can't be kept out.**
     - Each AP reports one entry per beacon, merging all its frame types, with one averaged RSSI. The backend uses that average.
     - Whether the AP's average includes the info slot's packets (−8 dBm on both beacons) isn't stated anywhere. The log argues against a large share.
     - A 15-minute test with the info slot off would settle it.
  6. **The log has no red line for anyone it has seen move.** A raised alert isn't logged, and 145's restart-check line is printed only before the first red for someone the process hasn't seen move. So a live red comes from the dashboard, or from a replay.
  7. **A Windows update can restart the laptop mid-test.**
     - At 14:50:52 on 21 Nov the laptop restarted for an update (the OS build changed), and that afternoon's test wasn't recorded.
     - Pause updates before a long test, as Herman did for the evening rerun.
- **Herman's decisions:**
  - **22 Nov:**
    - V5 is complete, and **147b is accepted**;
    - **F5t60s25 is kept as a candidate rule**, and F5t60k46 is out;
    - **the guard beacon is to be replaced** (Open #40);
    - next comes Prompt 148, then 139 with these findings (Open #38, #39), and the older suites' "fixes in a row" wording in 141 (Open #39).
  - **20 Nov:**
    - no cap on the median's list for now, with `F5t60c1800` noted for 140;
    - the three older suites' wording is left for 141;
    - both 147 branches are pushed with `-u`, after v13 and the scans, on Herman's word (done on 22 Nov).
- **The map fix (21 Nov),** committed on this branch at Herman's word:
  - **`b5f100d`:** the Patrol Reports page's route map is as wide as the dashboard's map from 1024 px up, and never wider than its card.
    - It uses 8 of the 12 columns of a grid at most 1600 px wide, through a container query (`globals.css`, "Patrol report map size").
    - Below 1024 px, and in print, nothing changes.
    - Frontend only: `patrol-reports/page.tsx` and `globals.css`.
  - **`3235c32`:** its `SYSTEM_OVERVIEW.md` line.
  - **Part B** of the same request, a checkpoint-dwell setting on Safety Settings, was built and tested in an export only. It stays out (Herman; Open #41).
- **Reading a live check from the log** (read-only, Git Bash; each folder's README has the commands):
  - **A window:** `skye-scratch\147b\tools\run_window.sh <export of 2013683> <start> <end> <count from> [<1-min from> <1-min to> ...]` replays it through 147b's real code. It lists every counted move, away fix and red.
  - **One beacon's stay:** `skye-scratch\147b\worker-far-spot\wfs_run.py` replays it from a put-down through 147, 147b, F5t60s25 and F5t60k46. It gives the wobble, the 2 m steps and the RSSI too.
  - **The redo's replay:** `l2_redo.py`, in the same folder, with timer stretches.
  - **Any rule:** `skye-scratch\147b\sweep2\` has the grid, the engine, and `check_f5t60.py --rule <id>`, the independent model for any F5t60-family rule.
  - **The timers:** the backend logs neither a raised alert nor a settings save's value. Take the timer stretches from the `PUT /settings/safety` times and Herman's notes.

## Prompt 147: a move needs three fixes in a row (19–20 Nov; superseded by 147b)

**Superseded by Prompt 147b, accepted on 22 Nov.**
- L1.3 failed on 20 Nov. Herman called a STOP, and 147b replaced the move rule with F5t60 (see "Prompt 147b").
- The code described next is 147 as built, at `a635117` on `fix/147-man-down-still`. The live tree has held 147b's code since 20 Nov.

- **What it does** (`backend/services/safety_service.py`, `backend/config/settings.py`):
  - **D1–D2, the rule:** an exact fix 2 m (the epsilon) or more from the exact anchor counts towards a move, and only the third in a row completes one. That fix re-anchors, restarts the stillness clock, clears the one-alert latch and counts as "seen moving", as a single fix did before.
    - A fix within 2 m resets the count. Fewer than three away fixes change nothing: a "lone jump".
    - While an amber waits to become red (`_check_upgrade()`), counted fixes don't stop the confirmation, and the third ends the run as movement.
    - The one- and two-AP path (`_check_approximate()`) is unchanged.
  - **D3, the setting:** `MAN_DOWN_MOVE_CONFIRM_FIXES` (`settings.py:36`, read at `:206-207`), default 3. It takes plain digits only, at least 1: anything else stops startup with one sentence. It isn't in the live `.env` or in `.env.example`, so 3 applies. A change needs a restart (Open #8).
  - Code: `_move_count` (`safety_service.py:41`) and `_completes_move()` (`:185`). `SYSTEM_OVERVIEW.md` §3.2, §7, §9 and §10 describe the rule.
  - Exact fixes come about every 2.0 s, so a real move counts about 4–6 s after it starts. Live, every real carry counted within 4–5 s of its first away fix, and no red came during any carry.
  - **No new log line:** a completed move or a lone jump logs nothing. To see them, replay the `[MEMBERSHIP-128]` lines (below).
- **Judgement calls** (in the report): a counted fix still ends an approximate run that hasn't alerted; `+3`, `3.0` and an empty value stop startup too; no log line.
- **Tests:** the new `f147_move_confirm_inprocess.py` passes 10/10, and fails 7 on `main`'s code.
  - Three older suites now move someone with N fixes in a row, reading the setting, with their counts unchanged: `man_down_latch_inprocess.py` #3, `cor03_coverage_edge_inprocess.py` #4 (also strengthened, to check that the upgrade really is cancelled) and `f145_stillness_restart_inprocess.py` #5 and #6.
  - On 147's code all 27 in-process suites passed (239 checks), and so did `selftest.py`, `run_smoke.py` and `vigi_131_test.py`.
- **The replay (V3):** fed through the real `check_man_down()`, 19 Nov's still stretch (00:02–01:23, man-down 60) gives 0 and 2 restarts, and the 60-minute reds at 01:02:14 and 01:05:47, the model's times. With the setting at 1, the per-call trace is byte-identical to `main`'s.
- **The live check (V5), 19–20 Nov, checked against the logs: failed at L1.3. Everything else passed.**
  - **The first hour (19 Nov, unplanned):** both beacons lay untouched from the 20:47:54 start. The reds came at 21:47:57 and 21:47:58, 60.0 minutes after their first fixes, with 0 moves, ignoring 17 and 28 lone jumps. On the same input, the rule before 147 restarts their clocks 20 and 34 times and gives no red.
  - **L2 (20 Nov, man-down 60):**
    - `worker-001`'s red came at 11:11:33, 60.0 minutes after its carry completed at 10:11:30.
    - `guard-001`'s came at 11:22:16, 63 minutes after Herman put it down at 10:19, because a move completed at 10:22:16. Herman may have been near it then (Open #38).
    - In each beacon's hour there were 0 completed moves, and 22 and 33 lone jumps were ignored.
    - The replay's reds match the live ones to the second. The rule before 147 gives 71 and 22 restarts and no red.
  - **L1.4 and L1.5 (19 Nov, man-down 1):** each red came 61–65 s after the beacon's last completed move.
  - **With 145's restart check:** after the 10:02 restart on 20 Nov, still at 1 minute, both beacons lay at spots with unresolved reds. The check held back both reds ("already raised for this spot", 10:03:22 and 10:03:25). Lone jumps no longer count as moving, so the check now runs for a still beacon.
  - **L1.3 failed.** On 19 Nov there was no 3-minute walk: `guard-001` moved only from 23:54:58 to 23:55:24. Herman reran it twice on 20 Nov, each time at man-down 1. The reds are replayed, because the backend doesn't log raised alerts.
    - **The 14:04 rerun:** a walk of about 75 s, not 3 minutes. Moves were counted only in its first 26 s. The red came at 14:05:57 (Herman's card agrees), 61 s after the last counted move and 12 s after the put-down.
    - **The 14:39 rerun:** 3 minutes by stopwatch, end to end along the floor, from about 14:39:15 to the 14:43:27 put-down.
      - The 14:40:37 anchor landed mid-floor. For 114 s after it, at most two fixes in a row were 2 m or more from it, so no move was counted.
      - **The red came at 14:41:39, while Herman was walking.** His card confirms it.
      - A second red came at 14:44:29, 62 s after the put-down.
    - **The rule before 147,** on the same walk, counted a move every few seconds (longest gap 28 s) and gave no red while walking. So the failure is new with 147.
  - **Done:**
    - L0, L1.2, L1.6, L2.1 and L3 (Herman's entries and the log).
    - Man-down was set back to 60 at 10:10:59 on 20 Nov, and again at 14:51:49 after the reruns. Neither value is logged; the first is shown by the 60-minute reds after it, the second is from Herman.
    - Herman resolved the reruns' reds at 14:38:32 and 14:57:44–46.
  - **Herman's times:** some of his entries are in UTC, and L1.4's is when he acknowledged the pop-ups. The report gives each one in local time.
- **Herman's decisions (20 Nov):**
  - **L1.3's failure is a STOP.** Don't push; 147 is on hold until its move rule is revised. (147b revised it, and was accepted on 22 Nov.)
  - **The single-position anchor is part of 147's revision.** The new anchor is the one fix that completes a move. That anchor lets noise near the 2 m edge complete a "move" for a still beacon: the untouched second red at 23:33:04 on 19 Nov. It also lets a walker who stays within about 2 m of it count as still: both L1.3 reruns.
  - **The 10:22:16 move is a note for 139** (Open #38).
  - **Later the same day:**
    - `guard-001`'s L2 hour is counted from the end of the 10:11 carry (10:11:30), not his 10:19 note: his 10:18 shift was under 2 m, which by design isn't a move;
    - on that reading F5t60 passes every case, so **F5t60 is the revised rule**;
    - **Prompt 147b builds it, in a fresh session**;
    - **the push stays on hold.** (Since 22 Nov, both 147 branches go up together, on Herman's word: Open #37.)
- **The revision: the DIAGNOSE sweep, 20 Nov** (`D:\DOWNLOAD\Y3S2\FYP\skye-scratch\147\sweep\`; its README has every rule, case and number, and how to rerun them).
  - **How it was run:** every logged case was replayed through 27 move rules (26 candidates, and the rule before 147 for reference), with epsilon at 2 m and exact fixes only.
    - Each rule ran in a patched scratch copy of 147's code, in all the places 147 changed. The branch and the live tree are unchanged.
    - The copy reproduces 147 as built, and the rule before 147, exactly.
  - **The cases:**
    - the two L1.3 walks, the 23:28 carry and the 23:54 walk;
    - the 1-minute still tests (L1.4, L1.5, after the 14:39 rerun, and the night's R6–R7 window);
    - the 23:33:04 red;
    - both beacons' still hours: 19 Nov from 20:48, today's L2 hour, and the 19 Nov overnight from 00:02 to 01:23.
  - **The pass test (Herman's):** no walk gets a red while walking at a 1-minute timer, and every still hour gets its red within a few minutes of 60.
  - **The two kinds of rule each fail one half.**
    - **The completing fix as the anchor, with "3 of the last 5":** walks pass, because during a walk that fix is usually an end of the path. But noise completes moves for a still beacon. `worker-001`'s overnight hour got 10 such moves and no red.
    - **A settled anchor (the median of the fixes since the move):** stops the noise. But during a walk in this room it settles mid-floor: the 14:39 walk got a red with every such rule.
    - **147 as built** fails the 14:39 walk, with a longest gap of 114 s.
  - **Chosen (Herman, 20 Nov): F5t60.** Prompt 147b built it, and Herman accepted it on 22 Nov (see "Prompt 147b").
    - A move counts when **3 of the last 5 exact fixes** are 2 m or more from the anchor.
    - The completing fix is the new anchor, **frozen while moves are being counted**.
    - **Once 60 s pass with no counted move, it settles** to the median, x and y separately, of the exact fixes since it was seeded. It updates with each new fix until the next move.
    - Cold starts and re-seeds settle the same way. In production the list can be bounded to the last 1,800 fixes, with the same results.
  - **On every case, F5t60 gives:**
    - no red while walking, with longest gaps of 42 s and 44 s;
    - still-hour reds at 60.0–60.8 minutes, `guard-001`'s L2 hour included at 60.2 from the carry's end;
    - no 23:33:04 red, and no 10:22:16 move.
  - **The H4 caveat:** the pass rests on counting `guard-001`'s L2 hour from the 10:11:30 carry end.
    - From Herman's 10:19 note, F5t60's red is at 52.7 minutes, and no rule would pass.
    - The only rules near 60 from 10:19 were 147 as built, and 3 of 5 and 3 of 6 with the completing fix as the anchor (63.3, 63.3, 62.3). They get there only through the 10:22:16 move, and each fails another case.
    - Herman decided to count from the carry end. His 10:18 shift was under 2 m, and by design that isn't a move.
  - **Independently checked:** a standalone model of F5t60 (`check_f5t60.py`) reproduces the replay's moves. That holds for both beacons on all three log sets, once the night's two amber-to-red upgrade re-seeds are included.
  - **Settling delays:** 45, 90 and 120 s also pass; 30 s fails, because it settles mid-walk.
  - **The other counts fail:**
    - 2 of 4 and 2 of 5 let noise back in;
    - 3 of 7 brings back a false second red;
    - 3 in a row with the same anchor still fails the 14:39 walk.
  - **Costs:**
    - **The first 60 s after a move still use a single-fix anchor.** There, the R7 window's two-cluster swing counted as moves. That 1-minute red came 106 s after the put-down instead of 62 s, and an 80-s pause got no red. At 60 minutes this costs under a minute.
    - **The walk margin is 16–18 s** at the 1-minute timer.
    - **The walks only test the frozen phase.** At a 1-minute timer the anchor can't settle mid-walk: when it would, a red is due anyway.
      - So these cases can't show how a walker fares after the anchor has settled.
      - That matters for timers between 1 and 60 minutes, and for someone who pauses over 60 s and then walks on near that spot.
      - The only evidence for that phase is the always-settled rule's 136-s gap in the 14:39 walk.
      - **Since then:** 147b's L2 redo (22 Nov, 3-minute timer) walked from a settled anchor through the spot where the beacon had lain. Its first move came 24 s in, and its moves were at most 60 s apart (see "Prompt 147b").
    - **The evidence is narrow:** one floor and two beacons.
  - **For 147b,** the sweep folder holds:
    - `export-f5t60\`: a scratch copy of 147 patched to run F5t60, with its `safety_service.py` as the reference;
    - `check_f5t60.py`: the standalone model;
    - the replay scripts, the case list (`cases.py`) and log slices of every case (`data\`);
    - `validate.py`: the self-checks;
    - `tools\run_window.sh`: for reading 147b's live check from the logs.
    - Its README says how to rerun all of it. It also says how to check 147b's build against F5t60 move for move: `run_grid.py --export`, then `compare.py` and `analyse.py`.
- **Reading a live check from the log** (read-only, Git Bash). These read 147's code; for 147b's, use the tools under "Prompt 147b".
  - From `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\147\replay\`: `bash run_l23.sh <window start> <window end> <count from> [<1-min from> <1-min to>]`, in local times. It replays the window through `export-a635117`'s code (a `git archive` of 147). It lists every completed move, lone jump and red, compares the rule before 147, and gives 5-minute RSSI medians.
  - From `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\147\evidence\`: `/d/DOWNLOAD/Y3S2/FYP/SKYE/backend/venv/Scripts/python.exe -B -I v5_track15.py <log> <person> <start> <end>` prints one beacon's positions and per-AP RSSI in 15-s bins.
  - The backend logs neither a raised alert nor a settings save's value. So take the 1-minute stretches from Herman's notes and the `PUT /settings/safety` times.
  - The replay's `/alerts` starts empty, so it raises reds that the restart check holds back live (10:03 on 20 Nov).
  - **To try a rule:** use the sweep (`skye-scratch\147\sweep\`).
    - `run_grid.py` runs a rule over the night, evening and day slices.
    - `analyse.py` scores it on every case.
    - New rules go in `run_grid.py`'s lists, and new cases in `cases.py`.
  - **For a window of the live logs through any scratch copy** (for example `export-f5t60`): run `bash tools/run_window.sh <export> <start> <end> <count from> [<1-min from> <1-min to> ...]` from the sweep folder.

## Prompt 143: the Floor Plans tab (17–18 Nov)

- **What it does** (in Manage Devices, unless it says otherwise):
  - **D1, placement guides:** **Walls** draws the room's outline and picks two of its walls. While an AP or camera is placed or dragged, two guides show its distances to them ("X … m", "Y … m"), and the place dialog takes typed X and Y. The walls are kept per floor in the browser (`localStorage`, `skye-wall-guides:<floorId>`), not in Firestore.
  - **D2, camera direction:** cameras store `facing_deg` (0 to under 360, clockwise from the top of the plan) and `fov_deg` (10–360; 90 when a facing is saved without one), both null until set. Both maps draw a cone under each camera with a facing; its handle in Manage Devices turns it.
  - **D3:** Deactivate is red, like Delete Floor.
  - **D4:** the Omada ingest writes each AP's IPv4 into its `/ap_heartbeats` node as `ip`, and a device placed from the "online but not placed" list is named by its IP.
  - **D5:** Safety Settings stays empty and can't save until the real values load, with Retry (Open #29).
  - **Follow-ups:** Add AP and Add CCTV start from an empty form; a dragged device's name and status are hidden while the button is held, and Esc cancels the drag.
- **Herman's decisions (18 Nov), amending 143's DECISIONS:**
  - **The walls (D1):** the room is an outline with any number of corners, drawn the way a zone is drawn: a click per corner, a right-click to close, Esc to clear the corners. For the walls only, Shift makes the wall being drawn level or upright. Every wall shows its length. Zones and walls share the drawing code (`PolygonDraft.tsx`).
    - X and Y are measured square to two of its walls more than 30° from parallel (a Y wall within 30° of parallel to the X wall is refused), to a wall's line extended when needed, drawn faint.
    - Typed X and Y land on the clicked point's side of each wall. A rectangle gives exactly the earlier results.
    - Walls saved in the earlier rectangle format read as none, to be drawn again.
  - **The default cone (D2.1):** a camera with no facing gets a dashed cone towards the map's middle, in Manage Devices only. It's saved only when its handle is released (a plain click counts) or Facing is saved in Edit camera. The dashboard draws no cone for it (`FloorMap.tsx`), and the panel says "Not set".
  - **Dragging:** the whole tooltip is hidden during any drag, with or without walls.
- **Tests:** `f143_camera_direction_inprocess.py` 14/14, `f143_ap_heartbeat_ip_inprocess.py` 9/9, and the Node check `f143_wall_guides_check.ts` 22 passed (see the harness table).
- **The live check (V5):** L0–L5 and L7 passed on 17–18 Nov, and the rewritten L0–L4 again after the outline and cone commits, with a zone drawn as before. **L6 (names from the IP) ran on 19 Nov** (see "Where things stand"). Herman removed the test camera afterwards.

## Prompt 145: alerts that stay dismissed (16–17 Nov)

- **What it does:**
  - **D1:** `POST /alerts/{id}/acknowledge` (admin or owner, else 403; 404 "Alert not found") writes `acknowledged_at` (UTC), `acknowledged_by` (the display name, or "admin") and `acknowledged_by_uid`, and nothing else. A second call keeps the first one's values. Acknowledged isn't resolved: only feedback resolves an alert.
  - **D2 (frontend; the review's FE-02):** the pop-ups are worked out from the live alerts: critical (`man_down`, `possible_man_down`, `collision`, `positioning_offline`), unresolved, not acknowledged, oldest first. An admin's ✕ acknowledges the alert for everyone; if that fails, the pop-up stays, with a toast. Anyone else's ✕ hides it in that tab until a reload. With two or more showing, admins get "Dismiss all (N)" at the top. Alert cards say "Acknowledged by <name> · <local time>".
  - **D3:** stillness `man_down` and `possible_man_down` alerts carry `floor_id` and their anchor. Before raising one for someone it hasn't seen move, a restarted backend reads `/alerts` once and doesn't raise a repeat (Open #1).
- **Herman's decisions** (also in the decisions table):
  - **16 Nov, option (c):** with one or two APs, a change of strongest AP counts, as a new approximate run and as "seen moving", only after a hold. Kept with it:
    - E1: the change counts as movement only if the old run had itself lasted the hold;
    - E2: the restart check matches any AP the run had as the strongest;
    - the setting `MAN_DOWN_AP_CHANGE_HOLD_S`.
  - **16 Nov:** the restart check counts only alerts from the last `MAN_DOWN_RESTART_MATCH_H` = 12 hours.
  - **17 Nov, the hold defaults to 120 s.** In a replay of 16 Nov, a beacon left on a desk was counted as moving up to once an hour at 30 s, and never at 120 s.
    - The hold is timed from the first reading away from the run's AP, whichever other APs are the strongest meanwhile, so a third AP doesn't restart it.
    - Only a reading back at the run's AP cancels it.
  - Neither setting is in the live `.env`, so the defaults apply. A change needs a backend restart (Open #8).
- **Tests:** `f145_acknowledge_inprocess.py` 7/7, `f145_stillness_restart_inprocess.py` 19/19, and `cor03_coverage_edge_inprocess.py` 12/12 (see the harness table).
- **The live check (V5, 17 Nov):**
  - **Overnight:** Herman restarted the backend at 02:45. At 03:45, guard-001's and worker-001's runs came due at the live 60 minutes. The restart check found their 23:34 alerts (unresolved, acknowledged) and raised nothing: "already raised for this spot", in 40 and 34 ms, with 58 alerts in `/alerts`. No alert was raised between 02:26 and the live check.
  - **L1 passed.** The backlog didn't pop up again in two tabs, after a reload, after a sign-out and in, or after the restarts. Herman had dismissed it himself: 52 alerts on 16 Nov at 21:10, and the two 23:34 ambers at 01:53.
  - **L2 passed,** with man-down set to 1 minute, then back to 60:
    - After a restart, both beacons got one amber each at 14:37:32: "nothing earlier for this spot in the last 12 h", in 40 and 36 ms. Dismiss all (2) closed both in both tabs.
    - After a second restart, both matched ("already raised", 71 and 64 ms, 60 alerts), and nothing popped up.
    - Once moved next to the EAP770, `guard-001` got a new amber with no restart-check line, which means a counted move. It came 4.7 minutes after the move rather than 2 (Open #27). ✕ closed it in both tabs.
  - **L3** (a non-admin's ✕) was skipped by Herman.
  - **Only the amber path ran live here:** with two APs placed, every reading was approximate. The red path's restart check passed live on 19 Nov (Open #1).

## Working methodology

- **Prompts:** work comes as numbered "Prompt N" specs (CONTEXT → DIAGNOSE → TASK → VALIDATION, with STOP conditions).
  - If DIAGNOSE contradicts the prompt or a STOP fires, stop and report; don't work around it.
  - A precondition that fails gets reported, not assumed.
  - Smaller requests also come as plain bullet lists (like the 7 Oct follow-ups).
- **Evidence:** use real measurements over assumptions. Cite `file:line`. Never fabricate a measurement or a "yes, it's live". If you said something wrong, correct it plainly.
- **Git:**
  - **How commits are made now (Herman, 29 Dec): the session prepares, Herman applies.** The session changes nothing in the live repo: no branch, commit, copy or push.
    1. The session commits in its own clone under `skye-scratch\<prompt>\`, reruns the tests, and runs `commit_scan.py` on every diff and message.
    2. It writes the commits into one file, from Git Bash: `git format-patch --stdout <base>..HEAD > <name>.mbox`. (PowerShell 5's `>` can change the encoding.)
    3. It tests exactly `git am <file>` in a fresh clone of the live repo, and gives Herman the tree hash to expect.
    4. Herman stops the backend if backend files change, runs `git am`, and checks the result with `git rev-parse "HEAD^{tree}"`. The commit hashes differ from the clone's; the tree hash must match. If `git am` stops, `git am --abort` puts everything back.
    5. Herman runs the pushes.
    - Plain `git am` works in the live tree, with its mix of CRLF and LF files; no `--keep-cr` (149, 29 Dec). Use it from PowerShell: Git Bash needs forward slashes in the path.
  - Prepare commits only when asked, and split them logically (frontend in its own commit).
  - Run `git diff --cached --stat` right before every commit.
  - **Push only when Herman says so.**
  - Work goes on **fix branches** cut from `main`. A prompt that needs a branch says so.
  - **HANDOFF.md and README.md are tracked.** Commit changes to them only when asked. Never modify `frontend/package*.json` (Herman's own lockfile update is `13491a9`) or `backend/encode.py`.
  - **The repo is public.** Never put the 134 review's text, or any description of a **security** finding (`SEC-xx`) that isn't fixed yet, into a tracked file, a commit message or a push. Correctness, reliability and documentation items can be described (the open threads below do), and so can fixed findings, whose IDs the commit messages already carry.
  - **Herman runs git commands himself from these messages**, including steps labelled as Claude's: on 16 Oct he ran the post-merge switch before anything was merged. Give him copy-paste commands in the order he should run them, with any precondition (such as "merged on GitHub") stated before the command. On 17 Nov he had Claude run the 145 push and the v9 commit and push, and on 18 Nov the 143 push and the v10 commit and push.
- **Secrets:**
  - Never print, log, write to a fixture, or commit:
    - `VIGI_CAMERA_PASSWORD`;
    - A1 (the camera digest's first hash, which is equivalent to the password);
    - any OpenAPI `stok`;
    - `VIGI_ALARM_PATH_SECRET`.
  - The password **is** on ffmpeg's command line while live view runs. Herman accepted that. Never print an ffmpeg command line.
  - Read `.env` with `dotenv_values`, checking only shape (length, character class), never the value.
  - Before every commit and push, scan the staged diff (or the push range) for the **real** `.env` values and print only key names. A small script does this; see "Environment quirks". Also search it for the real floor and building names, read from Firestore, printing counts only. Keep device addresses, MACs and key IDs out of tracked files.
    - `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` in `backend/.env` are the `.env.example` placeholders, so they always "match" `.env.example`.
- **Other actors:**
  - Herman, and the **Codex agent in VS Code** (`codex.exe`, `node_repl`). Snapshot (byte-compare) the live files before work, and re-check before copying in.
  - Someone deleted the GitHub branch on 7 Oct.
- **Browser data:** don't open Chrome's profile files (History, Sessions, IndexedDB, Cookies) unless Herman asks.
- **Herman's Chrome:** don't use it (Claude in Chrome) without asking him first (Herman, 18 Nov). A browser test touches only test devices on an inactive floor. On 27 Dec he asked Claude to recheck 148's L7 in it; that used one new tab, opened the camera's live view and changed nothing. On 29 Dec a separate session ran 149's live check in Herman's browser, in a second tab. Its steps 9 and 10 needed an inactive floor activated for about a minute and three test zones on the live floor; that was part of that check, not a new rule.
- **Live system:**
  - Herman's dev backend is `uvicorn main:app --reload --host 0.0.0.0 --port 8000` (backend venv). `next dev` is on :3000.
  - The live tree is on `main`. Switching it to another branch is Herman's to do.
  - Saving any `.py` under `backend/` reloads the backend. Each reload costs one new camera OpenAPI login, and produces a short burst of "RuntimeError: No response returned" tracebacks (see Open #15). On 17 Nov one was also followed by a 22 s Firebase hang (Open #15, parked for 140).
  - **go2rtc runs from Herman's own terminal** (`tools\go2rtc\.\start.ps1`). Herman decided on 7 Oct: no auto-start, and don't propose launchers again unless he asks.
  - **Never stop processes by name or path:** Herman's go2rtc and any scratch copy share an executable path. Stop only PIDs you started. (Claude killed Herman's go2rtc once on 7 Oct; `start.ps1` restarted it within 10 s.)
  - Build and test in a `git archive` export in the scratchpad, then copy into the live tree once by an explicit file list, then verify with `cmp`. Before copying, check that the live files are unchanged since HEAD; compare with CR stripped (see "Environment quirks"). Since 29 Dec a change reaches the live tree by Herman's `git am`, not by copying.
- **The camera's admin account locks after repeated failed OpenAPI logins** (errCode `-10030`). Never loop a login. RTSP logins (ffmpeg, probes) are a separate path; no lockout has been seen there.
- **Memory is tight on both PCs:** 2–3 GB free on the Intern laptop (2.25 GB at the start of 135, with Chrome using 4.4 GB), and 0.9–3 GB free of 15.7 GB on this PC on 13–14 Nov (`next dev` alone near 1 GB), 0.6–2.0 GB on 17 Nov, 0.3–2.3 GB on 18 Nov, about 0.4–0.8 GB on 19 Nov (Claude Code stopped a background watcher for low memory that night, so prefer short one-shot reads), 2.6 GB at 14:07 on 20 Nov, 0.9–4.6 GB during 147b's build that afternoon, and 2.8 GB at 12:02 on 22 Nov. For 145's and 143's test runs and `tsc` Herman asked Claude to check first that at least 1.5 GB was free, and to wait otherwise.
  - Long-running things go in Herman's own terminal.
  - Test suites may run side by side, except while Herman is recording (Herman, 28 Dec). `149\tools\lanes149.sh` does that and checks the free memory first.
  - Herman's rule since 131, which he confirmed on 18 Nov: **no multi-agent workflows or subagents.** This holds even when Claude Code's "Ultracode" reminder says to use workflows.
    - Claude ran multi-agent work on 3 Nov and 13–14 Nov despite the rule. Herman restated it for 145 (16 Nov) and 143 (18 Nov). On 18 Nov he allowed a workflow for the v10 commit alone, in his own words; it reviewed this file's changes.
  - **The advisor tool receives the whole conversation.** On 18–19 Nov it worked once, at about 175,000 tokens, and timed out three times after 6 minutes (`execution_time_exceeded`), at 358,000–520,000. Call it early in a session, or after `/compact`. On 20–22 Nov, after compactions, it answered.
- **Frontend builds:** never run `next build` in the live `frontend/`, because `next dev` shares `.next`.
  - Export to the scratchpad and junction its `node_modules` to the live one (`New-Item -ItemType Junction`). Remove the junction with `cmd /c rmdir <path>` (link only); **never `rm -rf` an export that still has the junction.**
  - Copy `frontend/.env.local` in for the build only, and delete it afterwards with a **literal** path.
  - Run `tsc --noEmit --incremental false` first. On this PC run it from PowerShell: Node isn't on Git Bash's PATH (see "This PC").

## Status by prompt

| Prompt | Topic | Status |
|---|---|---|
| 104–126, 128, Open #0 | earlier work (v3/v4) | on `main` |
| 127 | offline calibration replay | **blocked:** needs ground truth (Herman's notebook times and positions for the Sep 30 / Oct 1 captures), and the captures themselves, which were in the Intern laptop's archive |
| 129 | null-RSSI grace period | not started; in 139, keeping a reading 4 s instead of 2 gained nothing on the recording |
| 130, 131, 131b | VIGI recon, registry/alarms/health/panel, discovery | on `main` |
| **132** | **live video** | **done**: live check passed 7 Oct (Herman), on `main` |
| — | 7 Oct follow-ups (AP rename, CCTV icon, events scroll, alarm setup) | on `main`; Herman looked at the dashboard |
| — | man-down stillness latch (Open #1) | on `main` (`2f00309`, 9 Oct) |
| 134 | whole-project review | done (9 Oct); **lost** with the Intern laptop (it was only on the local branch `review/134`) |
| **135** | **credentials and quick safety stops** | **done**: live check passed (L1 16 Oct, on Herman's word; L3 14 Oct); on `main` (`13491a9`, 16 Oct) |
| **136** | **man-down and collision correctness** | **on `main`** (7 commits); V1–V5 passed 20 Oct; **live check V6 passed 19 Nov** |
| **142** | **floors and APs** (several active floors, AP colours, calibration memory, AP removal) | **on `main`** (8 commits); map fix confirmed live 3 Nov; **live check V5 passed 19 Nov** (L2.2 and L4.1 on an earlier run of Herman's) |
| — | stuck AUTHENTICATING screen (13 Nov) | fixed in `5f70fb7` (14 Nov), on `main`; see Open #24 |
| — | camera status colours (3 Nov) | committed 16 Nov as `9f28798`; on `main` |
| **145** | **alerts that stay dismissed** (acknowledge for everyone, the pop-up banner, no stillness repeat after a restart; the review's FE-02) | **on `main`** (5 commits); V1–V4 passed; **live check V5 passed 17 Nov** (L1, L2; L3 skipped) |
| **143** | **the Floor Plans tab** (placement guides from the room's walls, camera direction, red Deactivate, names from the IP; its D5 fixes Open #29) | **on `main`** (13 commits); V1–V4 passed; **live check V5 passed 17–18 Nov, and L6 on 19 Nov** (its optional L6.4 didn't run) |
| **147** | **the stillness-timer fix:** a move counts only after three fixes in a row (Open #31) | **superseded by 147b:** V1–V4 passed 19 Nov; **live check V5 failed at L1.3** (a red while walking, 20 Nov), and Herman called a STOP; F5t60 chosen from the DIAGNOSE sweep (20 Nov); 2 code commits and v12, pushed 22 Nov and on `main` under 147b's |
| **147b** | **the stillness-timer fix, revised:** a move is 3 of the last 5 fixes, and the anchor settles (F5t60; Open #31) | **accepted (Herman, 22 Nov), pushed 22 Nov and on `main`** (4 commits and v13, with the map fix); V1–V4 passed 20 Nov; **live check V5 complete:** L1 passed, L2 passed in its 22 Nov redo, and L3 passed for the worker; for the guard's L3 failure (STOP 3), the reruns point to the weaker guard beacon at a weak spot (Herman's reading; see "Prompt 147b") |
| **148** | **dashboard and editor fixes** (D1–D8: the tooltip, alert order and dates, cancel placing, the remembered floor, the calibration scale, the zone wording, the camera box, local alert times; plus report times and the alert link; Open #34, #35) | **done, pushed 27 Dec and on `main`** (11 commits and v14); V1–V4 passed 22 Nov; **live check V5 (L0–L9) confirmed by Herman 27 Dec**, with the camera-box fix `aabe57e` |
| **139** | **positioning, record and compare** | **done** (STOP 2 accepted 28 Dec); no code changed; the chosen change is 139b |
| **149** | **zones keep the shape drawn, and the smallest wins** (Open #33) | **done, pushed 29 Dec and on `main`** (2 commits and v15); **live check accepted by Herman 29 Dec,** with two gaps (see "Prompt 149") |
| **133** | **Ghost Patrol** (also covers 146's alarm check and 133-prep) | **done, pushed 29 Dec and on `main`** (7 commits and v16); **live check accepted by Herman 29 Dec,** with one false alert explained and some steps not run (see "Prompt 133") |
| 133a | a fallback for getting the camera's events | **dropped** (Herman, 29 Dec): the alarms arrive |
| **139b** | **the calmer dot:** the split, the last 3 reports, the calmer filter | **next** (Herman, 29 Dec); Herman is writing its prompt |
| 147c | man-down: the still beacon that got no red (Open #43) | planned, after 139b |
| 151 | an AI uniform check on camera frames | planned, after 147c; not designed yet |
| 150 | the collision warning (Open #44) | planned, after 151 |
| 137, 144, 138, 140, 141 | 137: rules and account controls (FE-02 moved to 145); 138: reports and simulator; 140: reliability; 141: docs; 144: the movement log (its prompt file exists and needs a refresh before it runs) | planned, in this order, after 150 (140 and 141 each have a note in #39; 138 has one in #42) |

## VIGI camera

### Hardware and network (verify before relying on it)
- **This PC (checked 14 Nov, updated 19 Nov):**
  - **Camera:** an InSight S245, found by discovery on 14 Nov at a lab address (its MAC and IP are in its Firestore record). It was registered again on 18 Nov at 04:01, with no checkpoint. **It isn't the InSight S445 measured on 5 Oct**, so the 5 Oct measurements below may not hold for it. Firmware 3.4.0 Build 260910 (Herman, 18 Nov).
  - **The PC:** on 19 Nov it used Wi-Fi only, with Ethernet unplugged, and that link runs through the third AP. Ethernet has a static lab address with no gateway, which is listed even with the cable out.
  - **APs:** all three post to `/telemetry/omada`. Every post on 19 Nov answered 200. Since 143 each AP's heartbeat carries the IP it posts from.
  - **OpenAPI:** on since 18 Nov, and its login works (Open #23). Port 20443 had refused the connection on 14 Nov.
  - **Password:** Herman changed the camera's admin password on 14 Nov, and `start.ps1` accepts the new one.
  - **Alarms:** `VIGI_ALARM_PATH_SECRET` is set, and alarms get through (Open #22).

The rest of this section is the Intern laptop and the 5 Oct camera, up to 16 Oct:
- **Camera:** InSight S445 v1.0, firmware 3.3.2 Build 260708.
  - A DHCP reservation for it was asked for, never verified.
  - Time zone UTC+08:00. Its clock runs about 0.7 s behind the laptop.
- **Laptop:** Ethernet gets its address from DHCP, and it kept moving: a different one on 6, 7 and 9 Oct, though the first was supposedly reserved in Omada, so **the reservation wasn't holding**.
  - **From 12 to 16 Oct the Ethernet link was down**, and only Wi-Fi was up, with a different address on each of 12, 15 and 16 Oct (go2rtc's WebRTC used the 15 Oct one).
  - While Ethernet was down, no AP report reached the backend: the 14 Oct and 15–16 Oct captures hold none. Check the link first if no markers move.
  - Live view follows the address automatically (see below).
- **Alarms:** they were arriving on 7 Oct (last checked 09:21; the camera panel shows "Working").
  - The camera's Alarm Server entry wasn't re-read; the OpenAPI can't read it.
  - Path: `/vigi/alarm/<VIGI_ALARM_PATH_SECRET>` on port 8000. Enhanced Alarm Message Service is ON and human detection is on.
- **APs** posted from one set of addresses on 7 Oct and another on 9 and 13 Oct. They have no reservations either.

### What the camera sends (130 captures, archived)
- **The push:** JSON only, with **no auth header**, so the path segment is the credential. A new connection per event.
- **Legacy format:** `event_list: [{dateTime, event_type: [...]}]`.
- **Enhanced format:** `camera: "1"`, `dateTime: "YYYY-MM-DD HH:MM:SS"`, `event_type` is a string, `extra_text` is a list of objects (`obj_num`, `region_id[]`, `obj_rect_info[]`).
- **Event types:** `MOTION` can arrive alone; only `PEOPLE` means a person. An empty scene sends nothing.

### Streams and APIs
- **Streams:**
  - `stream1`: H.264 High, 2688×1520, 25 fps;
  - `stream2`: H.264 High@3.0, 848×480, 25 fps, about 520 kbit/s with movement;
  - `stream6`: JPEG, 1 fps.
  - **This PC's camera** (27 Dec, the browser's `videoWidth` × `videoHeight` in the live view, 148's L7): HD 2688×1520 and SD 848×480, the same sizes.
- **RTSP:** port 554, Digest MD5, user `admin`. Audio is PCMA.
- **Measured 6 Oct (stream2):**
  - An IDR every 2.0 s, starting with the first frame after PLAY.
  - **Every frame ends with a 61–97 byte SEI NAL that carries the RTP marker bit.** That's what breaks go2rtc's RTSP reader.
  - The SDP advertises `a=smart_encoder:virtualIFrame=1`. The camera's web UI has no Smart Coding setting.
- **ONVIF:** port 2020. **OpenAPI:** HTTPS on 20443, self-signed. It has no method that reads the Alarm Server settings, so `alarm_config` is only ever `mismatch` or `unknown`.
- **Discovery:** answers one ONVIF WS-Discovery probe, with its MAC in a scope.

### Backend as built (131/131b; see the commit messages)
- **Settings:**
  - `VIGI_ALARM_PATH_SECRET`, `VIGI_CAMERA_PASSWORD`, both hidden from repr.
  - `VIGI_RAW_DUMP_ENABLED` (false).
  - `VIGI_LIVENESS_INTERVAL_S` 5, `VIGI_OPENAPI_INTERVAL_S` 300, `VIGI_OPENAPI_START_DELAY_S` 60, `VIGI_DISCOVERY_INTERVAL_S` 60.
  - For 132's settings, see "Live view".
- **Registry:** `buildings/{b}/floors/{f}/cctvs`, with `source_type`, `device_mac`, `channel`, `ip`, `checkpoint_ap_id` and `timezone`.
  - `camera_key` is `ipc:<MAC, no colons>:<channel>`.
  - `(device_mac, channel)` is unique.
  - On the Intern laptop the camera was on the old floor with **no checkpoint yet**. On this PC it's on the active floor, with no checkpoint since 18 Nov.
- **`POST /vigi/alarm/{secret}`:**
  - The secret is compared in constant time; a wrong one gets a 404.
  - Only a registered MAC from its registered IP is buffered and sets `last_event_at`.
  - Every logged path under `/vigi/alarm/` reads `/vigi/alarm/***`.
- **`GET …/cctvs/{id}/detections`:** last 15 minutes, in memory; `require_auth_strict`.
- **`POST /cctvs/discover`:** admin only.
- **Heartbeat** `/cctv_heartbeats/<MAC, with underscores>`:

  | Field | Meaning |
  |---|---|
  | `last_seen` | last TCP connect to port 554 that succeeded |
  | `last_event_at` | last accepted alarm |
  | `probe`, `probe_ok_at` | OpenAPI health |
  | `alarm_config` | `mismatch` or `unknown` |
  | `discovered_at`, `discovered_via`, `ip`, `ip_mismatch` | from discovery |

- **OpenAPI lockout guard:** `backend/logs/vigi-openapi-lockout-<camera_key>.json`.
- **`PATCH /buildings/{b}/floors/{f}/aps/{ap_id}`** (7 Oct, admin): renames an AP, name only.
  - The name is trimmed, at most 64 characters; blank or too long is a 422, an unknown AP a 404.
  - New patrol logs pick the new name up within the 30 s AP caches.

### Live view (Prompt 132, as built)
- **Flow:**
  1. An admin opens the camera panel (`CameraLiveView.tsx`).
  2. The browser makes a recvonly video-only offer, with no ICE servers, gathering for up to 2 s.
  3. It posts to `POST /buildings/{b}/floors/{f}/cctvs/{id}/webrtc`: `require_admin_strict` (401 without auth), 30/minute.
  4. The backend (`services/live_view_service.py`) checks:
     - the camera exists (404);
     - the offer only receives video (422; go2rtc would treat a sending offer as a publisher);
     - it isn't an NVR camera and has a MAC and an IP (409);
     - it was seen in the last 10 s (409 "offline").
  5. The backend then rewrites the go2rtc config if needed and checks that ffmpeg exists (503).
  6. It forwards the offer to go2rtc: `POST http://127.0.0.1:1984/api/webrtc?src=ipc_<MAC>_<channel>_sub` (or `_main` for HD).
  7. It returns **only the SDP answer**. Each opened stream logs `[LIVE] … answer candidates: <ip>:8555 tcp, <ip>:8555 udp`.
- **Errors are fixed sentences; go2rtc's error text is never passed on or logged.**
  - 503 "Live view isn't running on the server" (go2rtc down).
  - 503 "Live view hasn't picked up this camera yet…" (go2rtc returned 404).
  - 503 "isn't fully installed" (no ffmpeg).
  - 502 (stream failed) and 504 (too slow).
- **Binaries** (gitignored, in `tools/go2rtc/bin/`):
  - **go2rtc 1.9.14**, from the official GitHub release `go2rtc_win64.zip`: zip SHA-256 `dd4167d7…c939907`, exe `923d5725…7d68f8c`.
  - **ffmpeg 9.0.2**, gyan.dev essentials `ffmpeg-9.0.2-essentials_build.zip`: zip SHA-256 `60f46726…3fa2047ba`, exe `3256173f…1ed8edec`.
  - Both are unsigned; Defender scans were clean.
- **The config** is generated by the backend at `GO2RTC_CONFIG_PATH` (default `tools/go2rtc/go2rtc.yaml`, gitignored). It's written at startup, after every camera create, edit or delete, and before every viewing, but **only when its content changes**, and atomically.
  - `app.modules: [api, webrtc, exec]`. No RTSP module (so no RTSP server) and no HomeKit SRTP.
  - API on `127.0.0.1:1984` with `allow_paths: ["/api", "/api/webrtc"]` (no web UI, no streams/config/log API). go2rtc also refuses `exec` sources from its API.
  - `exec.allow_paths`: only the ffmpeg path.
  - WebRTC `listen` and `candidates` on `<LAN address>:8555`, `ice_servers: []`, filters `networks: [udp4, tcp4]`.
    - The address is `GO2RTC_WEBRTC_HOST`, else the local address on the route to the registered camera, else 127.0.0.1.
    - On the Intern laptop it followed the laptop: its Ethernet address on 7 Oct, its Wi-Fi one on 15 Oct.
  - `log.output: file:go2rtc.log`, at info level. go2rtc masks `${VAR}` values as `***` in its log.
  - Streams `ipc_<MAC>_<ch>_sub|main` are each `exec:<ffmpeg> -hide_banner -loglevel quiet -nostdin -fflags nobuffer -rtsp_transport tcp -i rtsp://admin:${VIGI_CAMERA_PASSWORD}@<ip>:554/stream2|stream1 -map 0:v:0 -c:v copy -bsf:v filter_units=remove_types=6 -an -f mpegts -muxdelay 0 -muxpreload 0 -`.
    - The pipe bypasses go2rtc's RTP depacketizer, and the bitstream filter strips the SEI.
    - `-loglevel quiet` keeps ffmpeg's error text, which would contain the address, out of every log and API response.
    - The file holds `${VIGI_CAMERA_PASSWORD}`, never the value.
- **Settings:**
  - `GO2RTC_API_URL` (`http://127.0.0.1:1984`).
  - `GO2RTC_CONFIG_PATH`.
  - `GO2RTC_WEBRTC_HOST` (empty means auto).
  - `GO2RTC_FFMPEG_PATH` (default `tools/go2rtc/bin/ffmpeg.exe`).
  - A relative path is taken from `backend/`.
- **`tools/go2rtc/start.ps1`**, run by Herman in its own terminal:
  - It reads `VIGI_CAMERA_PASSWORD` from `backend/.env` on every launch, rejects characters other than letters, digits and `- _ . ~`, and passes the password only through go2rtc's process environment.
  - It relaunches go2rtc when:
    - the config changes (a camera, or the laptop's address);
    - the password changes;
    - go2rtc dies.
  - Other `.env` edits don't relaunch it.
  - It stops go2rtc **with its process tree** (`taskkill /T`), so no ffmpeg is left on the camera.
  - It warns if ffmpeg is missing, and rotates `go2rtc.log` past 10 MB.
  - It prints only its own lines, such as "go2rtc running on 127.0.0.1:1984" and the restarts.
- **Why not the original plan:**
  - **Loopback:** a socket bound to the LAN address can't send to 127.0.0.1 on Windows (WSAEADDRNOTAVAIL, reproduced). A browser's WebRTC sockets are bound to the LAN address, so go2rtc can't be on loopback only. That's option A.
    - The laptop's own browser reaches its LAN address without leaving the machine. Windows Firewall's inbound **Block** rules for go2rtc (Public profile, created when the prompt was refused) keep other devices out; local traffic isn't subject to them (tested).
  - **The SEI bug:** go2rtc 1.9.14's `pkg/h264/rtp.go:45-48` drops a marked SEI under 128 bytes without flushing the access unit. With this camera, no frame is ever emitted: ICE and DTLS connect, but there's zero RTP. It's unchanged on master. That's option 2, ffmpeg. The upstream report is drafted in `docs/go2rtc-sei-issue.md`.
  - **Restart:** go2rtc's `POST /api/restart` does nothing on Windows (it uses `syscall.Exec`). Hence `start.ps1` watches the config.
- **Measured on 7 Oct, one HD viewer:**
  - go2rtc 0.64% CPU (5% of one core), 29 MB; ffmpeg 0.15% CPU, 19 MB. go2rtc idle is about 14 MB.
  - ffmpeg exits as soon as the viewer leaves.
  - Switching HD replaces the ffmpeg.
- **Listening:** `127.0.0.1:1984` (TCP), and `<LAN>:8555` TCP and UDP.
  - Per session, pion's mDNS also opens `0.0.0.0:5353` and an `0.0.0.0`/`[::]` pair on random ports. Herman accepted these (go2rtc can't turn them off).
  - Anything else listening off loopback would be a STOP.
- **Viewing from other devices:** not built. It would need an inbound Allow rule for TCP and UDP 8555, which Herman adds himself, plus dashboard access.

### Frontend as built (camera parts)
- **`CameraPanel`:** opened by clicking a camera marker.
  - Live video for admins; others see "Live view: admins only".
  - An HD toggle, which opens a new connection. Each opening starts in SD.
  - **The video's box** (148, D7): the stream's own shape once the video reports its size, else 16:9; the video covers it and reaches 1 px under the border, which is drawn on top (`aabe57e`).
  - States: connecting, live, the backend's sentence, camera offline, failed, with Try again.
  - Status, health and checkpoint rows.
  - **"Alarm setup"** from `last_event_at`:
    - green "Working: the camera's alarms are reaching SKYE (last one … ago)" within 24 h;
    - an older or missing alarm points to Settings > Event > Alarm Server;
    - human detection off still warns.
  - **The recent events list** scrolls in a box about 10 rows tall, with a sticky header and up to 200 rows.
- **`CctvIcon` / `CctvMarker`** (`components/map/CctvIcon.tsx`):
  - One glyph, a camera tilted down on a wall bracket, used in every place a camera is drawn.
  - On the maps it sits in a round chip. Since `9f28798` (16 Nov) the icon and its ring follow the status, like the APs, and the dashboard's status dot is gone.
- **Device editor:**
  - Camera add and edit, with the "online but not placed" list and Scan now.
  - **AP rename** (pencil on each AP row; the MAC is shown read-only).

### Herman's decisions
| # | Decision | Status |
|---|---|---|
| 2 | Patrol stays off until Ghost Patrol (both floors: `patrol_enabled=false`, empty route) | Ghost Patrol is built; patrol is off again since the live check (29 Dec) |
| 3, 4 | The verdict is stored on the patrol log; the window pads are ±10 s | done in 133; the pads are ±30 s since 29 Dec |
| 6, 7 | Live view over WebRTC with backend signalling; audio off | done (132) |
| A2 | `alarm_config` (mismatch/unknown) feeds the verdicts somehow | done in 133: `mismatch` means "Not checked" |
| A3 | Herman draws the camera's detection area | done, and redrawn on 29 Dec after the camera was moved |
| 7 Oct | Option A (WebRTC on the LAN address); option 2 (ffmpeg in front); mDNS sockets accepted; password on ffmpeg's command line accepted; API hardening; go2rtc started by hand (no auto-start); work on `main` (superseded: fix branches since 136) | done |
| 9 Oct | Man-down: latch one stillness alert per episode (Open #1) | done (`2f00309`) |
| 14 Oct | Remove the stray root `package-lock.json` and root `node_modules` (Herman ran the deletes; Claude Code's auto mode blocks them) | done (`73b0e3f`) |
| 15 Oct | The 134 review stays on the local branch `review/134` and is never pushed | moot: the review was lost with the Intern laptop |
| 15–16 Oct | `OMADA_INGEST_ALLOWED_IPS` stays unset until the APs have DHCP reservations; CIDR support was offered as a follow-up | standing |
| 16 Oct | 135 merged by fast-forward from Herman's terminal, without a PR | done |
| 19 Oct | The Intern laptop is gone, so the 134 review is lost | standing |
| 20 and 22 Oct | Reading `review/134` waived: for 136 (precondition 3 and DIAGNOSE 1, 20 Oct) and for 142 (P4, 22 Oct) | done |
| 21 Oct | 136 keeps both D1 behaviours (judgement calls 1 and 2 in its report) | done |
| 3 Nov | The three placeholder APs on the old floor were Herman's to handle (gone by 22:20) | done |
| 14 Nov | The AUTHENTICATING self-recovery fix: approved, then committed by Herman (`5f70fb7`) | done |
| 14 Nov | go2rtc 1.9.14 and ffmpeg 9.0.2 installed on this PC; `fix/142-floors-aps` pushed, not `main` | done |
| 16 Nov | The camera status colours committed (`9f28798`), not pushed | done |
| 16 Nov | 145: option (c), a change of strongest AP counts only after a hold, with E1, E2 and `MAN_DOWN_AP_CHANGE_HOLD_S` kept; the restart check looks back 12 h (`MAN_DOWN_RESTART_MATCH_H`); no multi-agent review | done (`a886862`) |
| 17 Nov | 145: the hold defaults to 120 s, timed from the first reading away from the run's AP (a third AP doesn't restart it) | done (`1c5f206`) |
| 17 Nov | Parked: restart repeats that only show at the 1-minute test setting (option (b), alerts storing every AP); one missed report restarting the 120 s hold; the 22 s Firebase hang after a reload (for 140); the camera's `ClientDisconnect` alarms | standing (Open #28, #27, #15, #22) |
| 17 Nov | 145's live check passed, L3 skipped; 145 pushed with `-u` (Claude ran it), not merged; HANDOFF v9 committed and pushed on 145 | done |
| 17 Nov | Safety Settings showing 5 min and 2 m when the backend is down: to be fixed in 143 (D5) | fixed (`97863ba`), on `main` |
| 18 Nov | 143: the dashed default cone in Manage Devices only (D2.1), saved by its handle's release (a plain click too); a dragged device's name and status hidden during any drag, and Esc cancels a held drag | done (`e0d5fec`, `d1da85c`, `102e60e`) |
| 18 Nov | 143, the walls (D1): an outline with any number of corners, drawn like a zone; X and Y square to two walls more than 30° from parallel; typed X and Y on the clicked point's side; old rectangle saves dropped | done (`4380058`) |
| 18 Nov | 143's live check passed except L6 (a dock day); 143 pushed with `-u` (Claude ran it), not merged; HANDOFF v10 committed and pushed on 143 | done |
| 18 Nov | Parked for 140: a position update for a device that doesn't exist answers 500, not 404 | standing (Open #30) |
| 18 Nov | Keep `origin/claude/repo-review-r1fviz` (no prune); no use of Herman's Chrome without asking, and browser tests only on test devices on an inactive floor; the no-multi-agent rule stands | standing |
| 19 Nov | 136-L1 cut the AP reports with the Omada IoT Transport Stream switch, not a cable or a firewall rule, because the PC's only link runs through the APs | done |
| 19 Nov | No waiting for the 60-minute reds in 143's L6.6: the restart test proves the red path at 1 minute | done |
| 19 Nov | Zones should keep their drawn shape, and the dashboard should remember the chosen floor | done: the floor by 148 (D4), the zones by 149 |
| 19 Nov | 136, 142, 145 and 143 merged into `main` with fast-forward pushes, and the local `main` reset to `origin/main` at about 04:09 (Herman ran both); HANDOFF v11 committed straight onto `main`, as the v7 docs were, and pushed (Claude ran it) | done |
| 19 Nov | 142-L2.2 and L4.1 passed on an earlier run, so only the backup floor's clean-up stays open from the live checks | standing (Open #32) |
| 19 Nov | Next: Prompt 147, the stillness-timer fix (a move counts only after three fixes in a row), then Prompt 148, the dashboard and editor fixes (the chosen floor remembered, the calibration rounding) | 147 superseded by 147b, accepted and pushed 22 Nov; 148 done 27 Dec (Open #34, #35 closed) |
| 19 Nov | After 148: 139 (positioning), the camera work (146 for the alarms, 133a, 133-prep and 133), then 137, 144, 138, 140 and 141; zone shapes (Open #33) after 144, and only if a real zone needs a slanted edge; the test-feedback clean-up (Open #36) before any real AI report or the demo; the backup floor's three test APs removed in 148's live check | replaced by the order of 29 Dec (below); 148, 139 and the zone shapes are done, and the test APs removed |
| 19 Nov | 147 built from `main`'s tip (`e632d13`), with Herman's backend and frontend stopped during the build and tests; copied into the live tree at 16:58 at Herman's word; not pushed | done |
| 20 Nov | 147's V5: Herman ran it on 19–20 Nov, and Claude checked it against the logs. L1.3 was rerun twice; the 14:39 rerun (3 minutes end to end) got a red while walking | failed at L1.3 |
| 20 Nov | L1.3's failure is a STOP for 147: no push, and the move rule is revised. The single-position anchor (the 23:33:04 red, both L1.3 walks) is part of the revision. The 10:22:16 move is a note for 139 (Herman may have been near it). Man-down back at 60 | done: 147b revised the rule (Open #38 stands) |
| 20 Nov | A DIAGNOSE sweep of 27 move rules over every logged case, with no change to the branch's code; F5t60 (3 of the last 5, with an anchor frozen while moving that settles after 60 s) passes every case. HANDOFF v12 committed on `fix/147-man-down-still`, not pushed | done |
| 20 Nov | `guard-001`'s L2 hour is counted from the end of the 10:11 carry, not the 10:19 note (the 10:18 shift was under 2 m, not a move by design). On that reading F5t60 passes every case, so F5t60 is the revised rule, built as Prompt 147b in a fresh session. The push stays on hold | done: 147b built 20 Nov, accepted 22 Nov |
| 20 Nov | 147b: no cap on the median's list for now (`F5t60c1800` noted for 140); the three older suites' "fixes in a row" wording left for 141; both 147 branches pushed with `-u` after V5, v13 and the scans, on Herman's word | standing (Open #39, #37) |
| 21 Nov | 147b's V5 L3: `guard-001` got no red, so STOP 3. No 147c; a side-by-side beacon test instead. The Patrol Reports map fix committed (`b5f100d`, `3235c32`), and the dwell setting kept out | done; dwell stays out (Open #41) |
| 21 Nov | The guard's transmit power changed from +4 to 0 dBm at about 01:15; the worker laid at the guard's L3 spot as a rerun, with updates paused | done: the worker passed live |
| 22 Nov | 147b's L2 accepted on its redo, without rerunning the 90 s rest; V5 complete and 147b accepted; F5t60s25 kept as a candidate, F5t60k46 out; the guard beacon to be replaced; next 148, then 139 with 147b's findings, and the older suites' wording in 141; HANDOFF v13 committed on `fix/147b-man-down-moves` | standing (Open #39, #40) |
| 22 Nov | Both 147 branches pushed with `-u` (12:32) and GitHub's `main` fast-forwarded to `b623aa5` (12:33); the local `main` reset to `origin/main`; 148 cut from `main` | done |
| 22 Nov | 148: D5 keeps px/m for an untouched distance on any floor, after Reset Points too; D8 in the browser's own time format | done (`a534a1f`, `0727945`) |
| 22 Nov | 148's four choices kept as built (D4, D2, D5, D3; see "Prompt 148"); two additions: report times in local time, and the Alerts page opening the alert a link names | done (`eebefc0`, `0e91e85`) |
| 27 Dec | 148's V5 (L0–L9) confirmed; Claude rechecked L7 in Herman's Chrome at his word, and the camera-box fix was committed (`aabe57e`); 80% real zoom clean (Herman) | done |
| 27 Dec | Zones keep the shape drawn, like the walls: planned after 144, no longer "only if a real zone needs a slanted edge" | done earlier than planned, by 149 |
| 27 Dec | HANDOFF v14 committed on `fix/148-dashboard-editor` as its own commit; 148 pushed and `main` fast-forwarded to `fde2ec5` that night (Herman ran both) | done |
| 28 Dec | 139's STOP 2: for 139b, the split with the last 3 reports and the calmer filter; its own prompt | next (29 Dec) |
| 28 Dec | 149: where zones overlap, the smallest by area wins everywhere; equal areas in a fixed order; a commit of its own | done (`3fefc1b`) |
| 28 Dec | 133's STOP 1 accepted: the detection area up to about 4 m round the EAP770, 30 s kept until L0, and short "Not seen" visits shown with their seconds but without an alert | done; the pad became 30 s on 29 Dec |
| 29 Dec | The overnight man-down test at the weak spot passed. The afternoon of 28 Dec stays open, for 147c | open (Open #43) |
| 29 Dec | 149's live check accepted with its two gaps, and the test zones deleted; Open #32 and #33 closed | done |
| 29 Dec | The session prepares an `.mbox` file; Herman runs `git am` and the pushes | standing |
| 29 Dec | The order: 133, 147c, 151 (an AI uniform check on camera frames), 139b, 150 (the collision warning), then 137, 144, 138, 140 and 141; 146 isn't needed | changed the same evening: 139b goes first (below) |
| 29 Dec | 133a dropped: it was a fallback for getting the camera's events, and the alarms arrive. 144 is the movement log; its prompt file needs a refresh before it runs | standing |
| 29 Dec | 133: 30 s is the default for `GHOST_PATROL_PAD_S` | done (`dd00515`) |
| 29 Dec | 133: "Not checked" when the camera sees movement but recognises nobody: rejected after the replay, because it also held back three real alerts. The commit and the replay stay in `skye-scratch\133\` | rejected (see "Prompt 133") |
| 29 Dec | 133's live check accepted; Patrol Reports shows "Seen" for the 15:17 visit | done |
| 29 Dec | 133 and HANDOFF v16 pushed, and `main` fast-forwarded to `b5eaea5` at 20:38 (Herman ran both) | done |
| 29 Dec | 139b goes before 147c, to fix the flickering position on the map. Herman is writing its prompt | next |

The design notes are in `docs/vigi-integration-design.md`: section 7 (Ghost Patrol) and section 8 (live view; **section 8 is partly superseded**, see Open #10).

## Field captures and archive
- **Archive (Intern laptop; not on this PC):** `C:\Users\Intern\Downloads\Omada\Project\skye-log-archive\`. Out of git, and `MANIFEST.csv` lists every file with its SHA-256. It holds:
  - every `skye*.log` recovered from the Recycle Bin (7 to 22 Sep, including the 10 Sep calibration run 2);
  - the field captures from **30 Sep** (`skye-20260930-052440.log`, AP data 13:24–13:48) and **1 Oct** (`skye-20261001-012430.log`, AP data 09:24–09:56), both with the dump on;
  - `vigi-2026-10-05\`: the alarm captures (redacted) and Prompt 130's retired `secret_path.txt`;
  - the old handoffs (7 and 8 Sep, and v4).
- **The dump-on logs contain the old Omada ingest token**, which was rotated on 13 Oct and is now worthless. Keep them out of git anyway. Since 135 (SEC-04), new dumps print `***` in its place.
- **The 10 Sep stationary evidence** is in `docs/evidence/`.
- **`OMADA_RAW_DUMP_ENABLED` is off** in `backend/.env`. The dump goes on only for captures, and each change needs a restart.
- **139's captures (28–29 Dec, dump on):** `backend/logs/skye-20261228-070738*.log`, 13 files, about 650 MB, from 15:07 on 28 Dec to 12:10 on 29 Dec. They hold the afternoon that failed, Herman's recording and the night (Open #43). 139's data slices are made from them, so don't delete them.

## Null-RSSI (unchanged since v4)
- No null-RSSI buffer or grace period exists. Nulls arrive as `"rssi": {}`, and the APs report about once a second.
- On the Sep 7 replay, a 2 s grace would lift 3-AP decisions from 73% to 95.5%. That's input for Prompt 129.

## Open threads — ask Herman, don't assume
1. **Man-down stillness alert flood: fixed and committed** (`2f00309`, 9 Oct). Herman chose latch once per stillness episode.
   - `_still_alerted` in `safety_service.py`: one stillness alert per episode, cleared wherever the anchor is (re)seeded (cold start, approximate→exact upgrade, movement past the epsilon). The 30 s gate stays.
   - A beacon that goes dark and comes back still within epsilon of the same anchor is the same episode, so there's no second stillness alert. A resolved alert doesn't re-fire until the person moves.
   - Test: `tools/harness/man_down_latch_inprocess.py` (6/6; the code before the fix fails 4, with 116 extra alerts in an hour).
   - **Since 145 (D3) the latch holds across a restart** for someone who hasn't moved since. Before raising a stillness `man_down` or `possible_man_down`, a restarted backend reads `/alerts` once. An unresolved alert (acknowledged or not) of the same type, for the same person, floor and spot (any AP the run had as the strongest), raised in the last 12 hours, isn't raised again, and the latch is set. Once the person has moved, alerting is as before. If the read fails, the alert is raised.
   - It logs one line per check: `[SAFETY] restart check for <person>'s <type>: read /alerts (N alerts) in M ms; already raised for this spot, not raised again`, or `…; nothing earlier for this spot in the last 12 h`. The read holds `pipeline_lock`: 34–71 ms live on 17 Nov, with 58–60 alerts.
   - **Live-checked on both paths:** the amber on 17 Nov (see "Prompt 145"), and the red on 19 Nov with three APs placed, man-down at 1 minute, on `guard-001`:
     - After a restart, one red came at 03:00:49: "nothing earlier for this spot", 47 ms, 85 alerts. An earlier red at that spot didn't count, because it had been resolved at 03:00:14.
     - With that alert unresolved and acknowledged, two more restarts raised nothing: "already raised for this spot", in 75 ms and 51 ms, 86 alerts, with new anchors 1.5 m and 1.1 m from the alert's.
     - After the beacon was carried around, a new red came at 03:12:30 with no restart-check line. It ended about 1 m from the old alert, which didn't block it, because the person had been seen moving.
     - Before 147, single noisy fixes also counted as moving, which skipped this check for a still person (#31). **Since 147, and now 147b (on `main` since 22 Nov), a move needs several away fixes** (147b: 3 of the last 5), so the check now runs for a still beacon. On 20 Nov, after the 10:02 restart at 1 minute, it held back both beacons' reds at spots with unresolved reds ("already raised for this spot", 10:03:22 and 10:03:25).
2. **`/alerts` was cleared before 5 Oct 11:13:** Herman did it (answered 9 Oct). Resolved.
3. **Prompt 127** needs ground truth for the Sep 30 and Oct 1 captures. The captures themselves were in the Intern laptop's archive and aren't on this PC.
4. **Prompt 129,** the null-RSSI grace period, is not started.
5. **The simulator's Ghost Patrol bug: fixed in 135** (`a0a081d`). Each scripted event now raises only its own alert. COR-12's second half, one `ghost_patrol` per cycle, is **done in 133**, in `ghost_patrol_service.py` instead of `verify_multimodal()`.
6. **Kalman lock-up** (`kalman_service.py`; COR-02 in the review): solves more than 8 m away are rejected and still refresh `_last_seen`. Recalibration also triggers it. **Fixed in 136** (`73f131a`), on `main` since 19 Nov.
7. **Sep 23 ingest latency** (median 322 ms, p99 2.3 s) is unexplained.
8. **`.env` changes need a backend restart.** `--reload` only watches `.py` files. (`start.ps1` re-reads the camera password by itself.)
9. **`GET /health/tracker`** has no frontend consumer.
10. **Stale docs.** README.md was rewritten in v7. The rest belongs to Prompt 141 (DOC-01, DOC-03, DOC-04 in the review), or to whichever prompt touches the code first:
    - **`docs/vigi-integration-design.md`:**
      - its header still says "nothing here is built";
      - **§8** describes the route as `/api/cameras/{id}/webrtc`, pins a fixed LAN candidate address, and has go2rtc reading RTSP itself. As built: the cctv-shaped route, an auto-detected LAN address, ffmpeg in front, and `start.ps1` restarts.
    - **`SYSTEM_OVERVIEW.md`** was brought up to date with the code on 18 Nov (`f12b968`).
    - **`backend/.env.example`:**
      - `MAN_DOWN_MINUTES` says "in a high-risk zone", but man-down ignores zones;
      - `COLLISION_DISTANCE_M` is described as a man-down movement distance.
    - **Docstrings:**
      - `kalman_service.py:15` still says "~2 s" cadence;
      - `patrol_tracker_service.py:15` still describes the 10 Sep set-up (three APs placed and online);
      - `check_collision` in `safety_service.py` says 30 s, but the code suppresses repeats for 10 s (fixed on the fix branches by 136).
    - The `TEMP-MEASURE-119` prints are still live (`patrol_tracker_service.py`).
    - Three older harness suites still describe a move as "fixes in a row" (#39, for 141).
11. **Radius settings:** `PATROL_PROXIMITY_RADIUS_M` is 1.0. The per-floor field is ignored, and a newly created floor would store 0.0. 139 measured what a bigger radius and a minimum time would do (see "Prompt 139"); 133 leaves the radius alone, and it's settled after more recorded visits.
12. **Unchanged since v3:**
    - the unidentified "Mystery Man" beacon;
    - whether 117's hysteresis is live is inconclusive;
    - an untracked Firestore composite index;
    - `eac8b38`'s beacon-delete cleanup ignores simulated beacons.
13. **User-owned:**
    - `backend/encode.py` (gitignored; a plaintext camera password): don't touch it. It isn't on this PC.
    - Firestore `man_down_minutes`: don't touch it.
    - `frontend/package*.json`: don't modify them. Herman updated the lockfile himself in `13491a9`. The root `package-lock.json` is gone (`73b0e3f`).
14. **DHCP:** on the Intern laptop the laptop's reservation didn't hold, the APs had no reservations, and the camera's reservation was never verified (see "Hardware and network"). Live view adapts by itself; check the camera's Alarm Server target if alarms stop, because it names the laptop's address. On this PC the target is one of this PC's lab addresses (alarms arrive with the right secret); none is known to be reserved, and on 14 Nov the PC left the lab network (see "Where things stand").
15. **Reload noise:** right after every backend reload there's a 1–2 s burst of 3–15 "RuntimeError: No response returned" tracebacks. These are requests queued during the reload, in Starlette's BaseHTTPMiddleware. It's pre-existing (also seen 5 Oct) and harmless, but noisy.
    - **17 Nov, 02:26: a 22 s Firebase hang after a reload.** Right after one reload, an RTDB heartbeat write on a fresh connection was reset and retried. About 20 s of AP posts have no log line; every one logged answered 200. **Parked for 140** (Herman, 17 Nov).
    - **20 Nov, 14:35:49: the same hang, without a reload, raised a false POSITIONING OFFLINE.**
      - An AP heartbeat write to RTDB waited 22 s on a connection the far end had closed: "ConnectionResetError 10054", then a retry at 14:36:11.
      - The write runs under `pipeline_lock` (`omada_ingest_service.py`), so every AP post queued behind it. They were answered 4–22 s late, none lost.
      - No heartbeat was updated for over 10 s (`AP_SILENT_AFTER_S`). The signal-loss sweep reads the heartbeats outside the lock, so it saw all three placed APs as silent. At 14:36:13 it raised one positioning_offline from that read, though the APs never stopped.
      - Herman acknowledged the alert at 14:37:19. The log has no feedback call for it, so it may still be unresolved.
      - **Fix ideas for 140:**
        - a short timeout on RTDB writes;
        - the heartbeat write outside the lock;
        - the sweep re-checking, under the lock, whether any AP has reported since its read, as it already does per person.
16. **`docs/go2rtc-sei-issue.md`: not posting** (Herman, 9 Oct). The ffmpeg workaround is enough for SKYE; don't raise it again unless he asks. The draft is kept: it cites `master` `c245815` (bug still there on 9 Oct) and links #2277 ("VIGI no video"). Its `/api/streams` figures come from the MP4 consumer, not WebRTC.
17. **Signal-loss man-downs after a backend restart or an AP outage** (REL-01, COR-06): restarts and AP outages can raise man-downs for everyone who is still present. **Fixed in 136** (`d64c72d`, `a971584`), on `main` since 19 Nov, and passed live (136-L1).
18. **Collisions against stale positions** (COR-04): collision checks don't look at a record's age or floor. In L3, 17 of the 30 collision alerts were the simulated forklift against the real worker's old position. **Fixed in 136** (`ce2e719`), on `main` since 19 Nov, and passed live (136-L3.2).
19. **L1's evidence:** Herman reported the AP posts answered 200 after the token rotation, but no capture on disk shows them. The next time Ethernet is up, confirm that `/telemetry/omada` answers 200 (a 401 means the controller's token doesn't match `.env`). **Confirmed on 14 Nov** on this PC: posts from the EAP660 HD and the EAP770 answered 200.
20. **Simulator limits, for 138:**
    - the `events` scenario's man-down segment can't raise an alert (COR-13);
    - its missed-checkpoint event isn't guaranteed in every cycle;
    - simulations write heartbeats for the real APs, so offline APs look online (REL-07).
21. **`backend/payload.json`** is untracked since 135, but the file stays in history. No history rewrite: that's Herman's call, and the token in it was rotated on 13 Oct.
22. **The camera's alarms arrive. Closed 29 Dec** (Herman, on 133's DIAGNOSE), so Prompt 146 isn't needed. The older notes below are kept in case the failure returns.
    - **19 Nov to 28 Dec:** 2,644 alarm posts, none refused, dropped or ended by `ClientDisconnect`; 2,637 have their "200" line. A post arrives 1.6 s after the event (median), 3.1 s at most.
    - **The other 7** took the backend over half a second (six 0.5–0.6 s, one 15.4 s). The camera had already hung up, and uvicorn then logs no answer. Their events were kept. No change needed.
    - **How often it reports a person who stands still** (133's live check, 29 Dec): gaps of 42 to 55 s between people events, and in one minute none at all. That's why Ghost Patrol's pad is 30 s.
    - **29 Dec, 12:38 to 16:26:** 533 more alarm posts, all answered 200.
    - **19 Nov:** 107 alarm requests between 00:04 and 02:03, all answered 200, with no traceback, after Herman set up the camera's alarm settings on 18 Nov.
    - **16–17 Nov:** alarms now arrive often in the daytime and still fail the same way. On 17 Nov, 164 requests failed between 07:27 and 14:09, with two `ClientDisconnect` lines each; the traceback opened was at `routes/vigi_routes.py:35`. There were similar bursts on 16 Nov. **Parked** (Herman, 17 Nov). The notes below are from 14 Nov.
    - Only two alarm POSTs arrived, at 02:25:00 and 02:26:24: the first about 2 min 10 s after the 02:22:44 backend start, the second about 18 s after the 02:26:02 start. Each came 7–15 s after a live-view open (02:24:53 and 02:26:10). Both carried the right secret (the 404 check at `routes/vigi_routes.py:32-33` comes first), and both failed with `starlette.requests.ClientDisconnect` at `routes/vigi_routes.py:35` (`await request.body()`). Each is logged twice, by SKYE's error handler and by uvicorn: about 475 lines per alarm.
    - **Mechanism:** once the client has hung up, uvicorn 0.30.1 (`uvicorn/protocols/http/httptools_impl.py`, `receive()`) returns `http.disconnect` and drops a body it has already buffered. So SKYE only gets alarms from a camera that waits for the reply. The 5 Oct camera did (it reset about 0.5 s after the reply); this camera is a different one.
    - **Not known yet:** whether those two were Test-button presses (the 5 Oct camera's Test sent no HTTP request at all) or real detections, whether the live-view opens just before them matter, and why only two arrived (a person in view should give an event every 1–7 s).
    - **The plan then** (133's DIAGNOSE answered it from the logs instead): start the backend, have Herman walk in view for 30 s with human detection on, and count the POSTs and how each ends. If real alarms fail the same way, capture one with `tools/vigi-listener/listener.py` (on another port; it refuses 8000–8003) before changing how SKYE receives alarms. Either way, `vigi_alarm` should log one line instead of the traceback on `ClientDisconnect` (offered, not done).
23. **This camera's OpenAPI: on, closed 19 Nov.** Port 20443 refused the connection on 14 Nov. Herman set it up on 18 Nov, and on 19 Nov the panel's health check read "Camera API reachable and the login works" (142-L6.3).
24. **The AUTHENTICATING fix (`5f70fb7`): what wasn't checked.**
    - `tsc --noEmit` wasn't run (0.9 GB free at the time). It has since exited 0 on two trees that contain the fix, both on 16 Nov: `9f28798`'s (the camera colours) and 145's frontend commit `794261a`'s. A `next build` in an export before the demo is still worth doing.
    - The error screen and the login-page changes were tested only in a harness (32 cases) driving the real `useAuth.ts`, not live. Live: a normal load (no console errors, no reload in 37 s) and a copy of `/dashboard` with its scripts stripped (reloaded once at 20.04 s, then the hint, no loop).
    - If the `users/{uid}` read hangs (a network that doesn't answer), the error screen comes at about 40 s or later: the loader is still up at 20 s, so the page reloads once, and the reloaded page waits for Firebase Auth's start-up and then the 15 s read limit. The 25 s hint can only show on the reloaded page (about 45 s), so it may never appear. With no network at all, Firestore fails at once and the error screen comes within seconds, with no reload. Both come from reading the SDK source in the 14 Nov review, not from live tests.
    - The scratch copies and tests were in the 13 Nov session's scratchpad (`authfix2`), which is temporary.
25. **The camera panel's header sits under the Navbar** (142's report, L6): close the panel with Escape or a click on the map, and don't click the top-right corner, where Sign out is. Whether to fix it is Herman's call.
26. **Docs left stale by 136, 142 and the camera colours** (each report lists them under its stale docs): `README.md:467` (the simulators and several active floors), `skye-presentation.html:1266-1267` ("8 s AP, 15 s CCTV", but both hooks use 10 s; examiners read it, so it's Herman's call), and the `probe_ok_at` notes in `backend/services/camera_health_service.py:11-12` and `docs/vigi-integration-design.md:122`. v8 to v12 cover the HANDOFF lines.
27. **One missed report restarts the 120 s hold (17 Nov; parked).**
    - With one or two APs, a change of strongest AP counts only once the run's AP has gone 120 s without being the strongest. Any single reading where it wins again restarts the 120 s.
    - In L2, `guard-001` sat right next to the EAP770 (median -46 dBm). The EAP660 HD still heard it (median -62 dBm) and won the few readings, about 2%, where the EAP770 missed the beacon. So the move took 4.7 minutes to count instead of 2.
    - With more misses, a real move might not count for a long time, and the run, already alerted, raises nothing new at the new spot.
    - Options are in 145's report: cancel a change only after two or more readings back in a row, or don't let a reading cancel it when the new AP is absent from that reading.
28. **Restart repeats at the 1-minute test setting (17 Nov; parked).**
    - In a replay of the night of 16–17 Nov at man-down 1 minute (89% of readings from one AP), 4 of 213 simulated restarts repeated an amber within 3 minutes. In the daytime it was 0 of 286.
    - In each, the old alert was at the AP heard least, and the new run hadn't had that AP before it came due.
    - Herman: they only show at the 1-minute test setting, so no fix now. **Option (b), alerts storing every AP their run had, is parked for later.**
29. **Safety Settings showed 5 min and 2 m when the backend was down (17 Nov). Fixed** by 143's D5 (`97863ba`), on `main` since 19 Nov.
    - With 143 the boxes stay empty and Save stays off until the real values load, with Retry. It passed 143's live check (L7).
30. **A position update for a device that doesn't exist answers 500, not 404 (18 Nov; parked for 140).**
    - `PATCH …/aps/{ap_id}/position` (`routes/floor_routes.py:251`) and `PATCH …/cctvs/{cctv_id}/position` (`:388`) update the Firestore document without checking that it exists, so a drag of a device removed meanwhile gets a 500. Seen on 18 Nov for an AP. **Parked for 140** (Herman, 18 Nov).
31. **Single noisy positions restarted the stillness clock (found 19 Nov). Fixed by Prompt 147b, accepted on 22 Nov, pushed and on `main` since 22 Nov.**
    - 147b's rule, F5t60, is on `main`. Still beacons get their 60-minute reds: V5's L3 worker, and both beacons in the 21 Nov evening rerun. Walks get no red while walking. Its known limits are #39, and the guard beacon's part in L3 is #40.
    - Prompt 147's first fix (three in a row) failed its live check at L1.3 and was replaced by 147b (see "Prompt 147").
    - The notes below are from before the fixes.
    - `check_man_down()` treats one exact fix 2 m or more from the anchor as movement. It moves the anchor, restarts the clock and clears the one-alert latch.
    - Both beacons sat still from 00:02 to 01:23 on 19 Nov. `guard-001`: 2,299 exact fixes, 95% of them within 0.41 m of its usual spot, yet the clock restarted 32 times and its longest unbroken stillness was 13.5 minutes. `worker-001`: 2,274 fixes, 177 restarts, longest 17.7 minutes.
    - So the 60-minute setting raised nothing, and the red expected at about 01:02 never came. The 1-minute live tests can't show this.
    - A 5-minute timer would still have fired, at about 00:07. But the same jumps can repeat a still person's alert at short timers, and they count as "seen moving", which skips the restart check (#1). In 136-L2.6 a 4.3 m jump at 02:17:14 ended `guard-001`'s upgrade from amber to red.
    - **Replay:** if a move needed 3 fixes in a row (about 6 s), the clocks would have restarted 0 and 2 times, and the 60-minute reds would have come at 01:02:14 and 01:05:47. Two in a row is enough for `guard-001` only (`worker-001` still restarts 71 times).
    - **Method:** the `[MEMBERSHIP-128]` log lines hold the x and y that `run_all_checks()` receives. The replay reproduced every stillness alert and restart check of 19 Nov, with the same anchors. The replay scripts, the log slice they read and a README are in `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\147\replay\`.
    - **Decided** (Herman, 19 Nov): a move counts only after three fixes in a row. Prompt 147 made that change on 19 Nov. Live on 147's code, still beacons reached their 60-minute reds (21:47:57 and 21:47:58 on 19 Nov, 11:11:33 and 11:22:16 on 20 Nov).
    - **Found in the live check (20 Nov):** the single-fix anchor fails both ways.
      - Noise near the 2 m edge completes "moves" for a still beacon: the 23:33:04 red.
      - A walker who stays within about 2 m of the anchor counts as still: the L1.3 reruns.
      - Herman made both part of 147's revision, and chose the sweep's F5t60 for it, to be built as Prompt 147b (see "Prompt 147").
    - **Not solved by 139, which changed no code; input for 147c:**
      - the 10:22:16 note (#38);
      - the two-cluster swing seen at 03:05–03:11 on 19 Nov (147's V3). Even F5t60 counts it as moves in the first 60 s after a move;
      - 147b's known limits (#39).
32. **The backup floor's clean-up (19 Nov). Closed 29 Dec.** Herman removed its three test APs in 148's live check (L4.1), and its old test zone was deleted on 29 Dec at 12:44. The floor is inactive and empty.
33. **Zones lose their drawn shape (Herman's request, 19 Nov). Closed 29 Dec: fixed by Prompt 149** (`44d3fe5`, and `3fefc1b` for overlaps), live check accepted. Zones drawn before 149 stay rectangles until they're drawn again; none was left on 29 Dec. See "Prompt 149".
34. **The dashboard forgets the chosen floor (Herman's request, 19 Nov). Closed: fixed by 148's D4 (`b8cbc2e`), passed V5's L4 on 27 Dec.** The choice is kept in localStorage (`skye-dashboard-floor`); an inactive remembered floor falls back to the first active one. The notes below are from before the fix. With two active floors, leaving the dashboard and coming back shows the first active floor again. `FloorMapArea.tsx` keeps `selectedFloorId` in component state, so it's lost when the page unmounts. Herman wants the choice remembered. It's a small frontend change, in Prompt 148.
35. **Recalibrate moves the scale slightly when the distance isn't edited (19 Nov). Closed: fixed by 148's D5 (`a534a1f`), passed V5's L5 on 27 Dec** (an untouched distance kept 37.09 px/m on the backup floor, after Reset Points too). The notes below are from before the fix. `CalibrationTool.tsx` rounds the suggested distance to 1 cm and recalculates the scale from it, so a short line shifts the scale: on the backup floor 37.11 became 37.18 with 1.79 m, then 37.09 with 1.81 m. Points far apart make it tiny. A small fix could keep the current scale when the suggested distance is saved unedited. Herman asked why it happens. Prompt 148 covers it.
36. **Test feedback is in the AI reports' context (19 Nov).** All 45 documents in Firestore `feedback` come from the live checks: 43 `fixed` and 2 `confirmed`, none `false_alarm`. `rag_service.py` offers them to the reports as "Similar past incidents". **When:** a short clean-up before any real AI report or the demo (Herman, 19 Nov).
37. **Prompt 147's open questions (20 Nov): answered by Herman the same day. Closed: the push was done on 22 Nov** (both branches with `-u`, then `main` fast-forwarded to `b623aa5`).
    1. **L1.3:** rerun twice, and it failed (see "Prompt 147"). **It was a STOP: 147 went on hold, and 147b revised its move rule** (accepted 22 Nov).
    2. **The untouched second red at 23:33:04 on 19 Nov:** part of 147's revision, not a 139 note. It has the same cause as L1.3's failure: the anchor comes from a single position.
    3. **The 10:22:16 move on 20 Nov:** Herman may have been near `guard-001` then, so the cause is uncertain. It's a note for 139 (#38).
    4. **The push:** since 147b's acceptance (22 Nov), both 147 branches go up together, at Herman's word:
       - first the range scan, which covers both: every commit from `origin/main` to the tip, each diff and each message, with `skye-scratch\143\commit_scan.py` and the `.env` scan. Herman asked for it after the v13 commit; run it again after any later commit;
       - then `GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=never git push -u origin fix/147-man-down-still fix/147b-man-down-moves`.
       - Merging into `main` is his call.
38. **Notes from 147 (20 Nov).**
    1. **A note for positioning: the 10:22:16 move on 20 Nov, possibly caused by Herman.** 139 didn't look into it.
       - `guard-001` had been set down 1.7 m from its anchor.
       - Then one AP heard it 5 dB weaker, and its fixes' median shifted about 0.4 m. So three fixes in a row landed just past 2 m (2.01, 2.34 and 2.32 m) and completed a move.
       - Its 60-minute red came 63 minutes after the put-down. F5t60 doesn't make this move.
    2. **The single-position anchor (the 23:33:04 red, both L1.3 walks): moved to 147's revision** (Herman, 20 Nov), which is F5t60, built in Prompt 147b and accepted on 22 Nov. The 23:33:04 red is also in the safety report on slide 16 of Herman's deck.
    3. **By design, unchanged:** a set-down within 2 m of the anchor isn't a move, so the clock keeps running from the earlier anchor (`guard-001`, about 10:18 on 20 Nov). With F5t60 the anchor then follows the beacon as it settles. Its L2 red comes 60.2 minutes after the carry ended, which is how Herman decided to count that hour (20 Nov), and 53 minutes after the 10:18 shift.
39. **147b's known limits, and notes for later prompts (22 Nov).** The evidence is under "Prompt 147b".
    - **For positioning.** 139 changed no code, so these stand; 1, 2 and 6 are input for 147c:
      1. a move re-anchors at an outlying fix, so one noise burst becomes 4–6 moves;
      2. an 8 s blockage at the nearest AP gave a still beacon 2 counted moves;
      3. V5's L1.1 carry, about 5 m by Herman's measure, showed as 2.3 m in the fixes;
      4. the info slot's frames share each AP's one averaged reading for the beacon, which the backend can't split. Whether the average includes them is unknown (139's optional test of it wasn't recorded);
      5. a spot a few metres from every AP, weak at one of them, is noisy, most of all for a weak beacon (the guard's L3 spot, #40);
      6. **F5t60s25 is kept as a candidate rule** (stricter once the anchor has settled; Herman, 22 Nov). Its known cost: small or badly placed carries, like L1.1, may not count, and a latched red then stays latched. F5t60k46 is out.
    - **For demos and tests:**
      - the L2 redo's walk had a 60 s gap between counted moves, so use a 3-minute timer, not 1;
      - pause Windows updates before a long test (one restarted the laptop mid-test on 21 Nov);
      - the log has no red line for anyone it has seen move, so take live reds from the dashboard or a replay.
    - **For 140:** the median's list has no limit. The sweep's `F5t60c1800` (the last 1,800 fixes) gives the same results on every logged case, if a cap is wanted.
    - **For 141:** three older suites still describe a move as "`MAN_DOWN_MOVE_CONFIRM_FIXES` exact fixes in a row".
      - That is how they move someone, and it's a move under 3 of 5 too, but it reads like 147's rule.
      - The places: `man_down_latch_inprocess.py:8` and `:111`; `cor03_coverage_edge_inprocess.py:12` and `:173-174`; `f145_stillness_restart_inprocess.py:20-21` and `:213`; and those suites' rows in `tools/harness/README.md` (190, 199 and 209).
40. **The guard beacon is to be replaced (Herman, 22 Nov).**
    - `guard-001`'s beacon was the noisier of the two in every comparison on 21 Nov. Side by side, it arrived 2–8 dB weaker at the two EAP660 HD.
    - Herman reads its V5 L3 failure as that beacon at a weak spot (see "Prompt 147b").
    - Until it's replaced, test stillness with `worker-001`, or expect noise moves from the guard at spots a few metres from every AP.
    - **The new beacon:** register it in Firestore (its address goes there, not here), and match its settings to the worker's: the iBeacon slot at 0 dBm and the info slot at −8 dBm. The old guard was at +4 dBm until about 01:15 on 21 Nov.
41. **The checkpoint-dwell setting (part B of Herman's 20 Nov request): built, not copied or committed. It stays out (Herman, 21 Nov).**
    - It lets an admin set the dwell that a compliant checkpoint visit needs, stored in its own document, `settings/patrol`, not in `settings/safety`.
    - Built and tested in an export only, with its new suite at 12/12. The patches, files and report are in `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\patrol-map-dwell\`.
    - Only on Herman's word. Part A, the map, is committed (`b5f100d`, see "Prompt 147b").
42. **What 148 left as it was (22 Nov; found, not asked).**
    - **`frontend/services/patrolLogService.ts:19`** slices `expected_arrival` to its UTC date, in `getDistinctShifts`, which nothing calls.
    - **The Reports page's safety-event picker** (`reports/page.tsx:368`) shows `date_str`, the UTC date `llm_service.py:107` takes from the alert timestamps. Those are the AI reports' dates, so they go **with 138**, as do the dates inside a report's own text.
    - **The Alerts page doesn't scroll to an alert a link selects** (148's `?id=`): the card is selected and highlighted but may be further down the list.
43. **A still beacon got no red man-down on the afternoon of 28 Dec. Open, for Prompt 147c.**
    - **What happened:** `worker-001` lay still from 16:01 to 21:12; the place wasn't noted. From 16:02 to 18:48 and 18:53 to 20:52 the live positions give **286 false moves** under 147b's rule, and no 60-minute red.
    - **The overnight test at the weak spot passed** (28–29 Dec; the weak spot is where the worker's beacon lay on the evening of 21 Nov). Reds came at 23:40:49, 01:00:41 and 04:28:17, each an hour after the last counted move. The last two match the Alerts page to the second. The first is from the logged positions only, from before the beacon was laid exactly on the spot. In 11.8 hours there were 6 false moves, at two moments.
    - **The night doesn't clear the afternoon,** because the beacon lay differently: one AP heard it at −63 to −68 dBm in the afternoon and −56 dBm at night. That can be another place, another height or another side up.
    - **What a false move costs:** up to an hour. In the night a red would have come on time from 86% of the start minutes; over all the still hours in the logs it's 82% for the worker.
    - **None of 139's candidates cures it.** In the replay of those hours today's code counts 302 moves, and the calmer ones 338 to 401.
    - **A lead, not tested:** the signals of all three APs repeat every 36 s, and the repeat reaches the positions, most strongly in that afternoon. A step of 12 s fills the rule's whole window of 5 fixes, so it can look like a real move.
    - **Data for a fix, offline:** `139\data\aft28.json` is the whole afternoon with every AP report, and `s1_29.json` the night. Also look at #31's two-cluster swing and #39's points 1, 2 and 6.
44. **The collision warning comes too late (found by 139, 28 Dec). Open, for Prompt 150.**
    - Herman's eight straight walks at 1 m/s, with a pretend still forklift at four distances and six timings, through the real `check_collision`: 192 warnings. A perfect one comes 3.0 s before the walker is within 2 m.
    - **In the middle case it comes 0.1 s after that moment.** 47% come before it, and 34% at least 1 s before.
    - **Why:** on these walks the position is about 1.8 m off and 1.3 s behind, and the look-ahead is only 3 s.
    - **False alerts too:** while Herman stood still for 8 s before a walk, there was an alert against a forklift 5 to 8 m away in 21% of the cases.
    - Herman's true position can be 1 to 2 s off, so these numbers are rough. 139b doesn't change this warning, by design.
45. **Ghost Patrol: small things left from 133's live check (29 Dec).** None blocks anything.
    - Before patrol is turned on again, check that the camera still has its checkpoint, and that `People` rows arrive for someone standing there.
    - "Not checked" on the Patrol Reports page hasn't been confirmed by eye. The next time the camera is offline during a visit, look at it.
    - L5 with a second person hasn't been tried.
    - The rejected option (see "Prompt 133") was judged on one afternoon with seven alerts (the two from the set-up and L0 weren't in the replay). Look at it again only if false alerts come back with a camera whose area is right, and then with more recorded days.

## Test harness (`tools/harness/`; `tools/harness/README.md` has the commands)
- **Point it at a `git archive` export, never the live `backend/`:**
  ```bash
  git archive HEAD backend tools | tar -x -C "$exp"
  ```
  Run with `py=backend/venv/Scripts/python.exe`, as `"$py" -B …`. It refuses port 8000.
- **The suites and expected results:**

  | Suite | Expect |
  |---|---|
  | `selftest.py` | PASS |
  | `run_smoke.py` | 46/46 requests answered 200 |
  | `vigi_131_test.py --port 8003` | 34/34 |
  | `vigi_131_inprocess.py` | 5/5 |
  | `vigi_131b_inprocess.py` | 9/9 |
  | `vigi_132_inprocess.py` | **29/29** (fake go2rtc; a `ConnectionAbortedError` traceback from the fake's slow reply is expected) |
  | `ap_rename_inprocess.py` | **4/4** |
  | `man_down_latch_inprocess.py` | 6/6 (since 147, #3 moves with N fixes in a row) |
  | `sec04_dump_redaction_inprocess.py` | 5/5 |
  | `sec01_ingest_fence_inprocess.py` | 9/9 |
  | `cor05_sim_cleanup_inprocess.py` | 8/8 |
  | `cor12_sim_events_inprocess.py` | 7/7 |
  | `cor01_timestamps_inprocess.py` | 7/7 |
  | `cor08_ap_delete_inprocess.py` | 6/6 |
  | `rel01_ap_outage_inprocess.py` (136) | 7/7 |
  | `cor03_coverage_edge_inprocess.py` (136, 145, 147) | **12/12** since 145 (it sets the AP-change hold to 30 s; since 147, #4 moves with N fixes in a row) |
  | `cor06_restart_dedup_inprocess.py` (136) | 6/6 |
  | `cor04_collision_age_floor_inprocess.py` (136) | 6/6 |
  | `con03_sweep_lock_inprocess.py` (136) | 5/5 |
  | `cor02_kalman_lockup_inprocess.py` (136) | 5/5 |
  | `f142_active_floors_inprocess.py` (142) | 11/11 |
  | `f142_ap_resolution_inprocess.py` (142) | 11/11 |
  | `f142_sweep_inactive_inprocess.py` (142) | 7/7 |
  | `f142_calibration_inprocess.py` (142) | 8/8 |
  | `f142_ap_delete_inprocess.py` (142) | 7/7 |
  | `f145_acknowledge_inprocess.py` (145) | 7/7 |
  | `f145_stillness_restart_inprocess.py` (145, 147) | 19/19 (it sets the AP-change hold to 30 s; since 147, #5 and #6 move with N fixes in a row) |
  | `f143_camera_direction_inprocess.py` (143) | 14/14 |
  | `f143_ap_heartbeat_ip_inprocess.py` (143) | 9/9 |
  | `f147_move_confirm_inprocess.py` (147, 147b) | **10/10** (on the code before 147 it failed 7; 147b changed #1, #3 and #8 for its rule) |
  | `f147b_move_window_inprocess.py` (147b) | **10/10** (on 147's tip it fails 8, both walk checks among them) |
  | `f149_zone_shape_inprocess.py` (149) | **31/31** |
  | `f149b_zone_overlap_inprocess.py` (149) | **17/17** (13 fail with only 149's first commit) |
  | `f133_ghost_patrol_inprocess.py` (133) | **43/43** (on the code before 133, 36 fail) |

  - **The Node checks** (frontend logic, not Python), from PowerShell, each needing `frontend/utils` beside `tools/`:
    - `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools\harness\f143_wall_guides_check.ts` (143): expect `22 passed`;
    - `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools\harness\f148_dashboard_check.ts` (148): expect `20 passed`. On the code before 148 it stops with `ERR_MODULE_NOT_FOUND`;
    - `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools\harness\f149_zone_shape_check.ts` (149): expect `24 passed`;
    - `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools\harness\f149b_zone_overlap_check.ts` (149): expect `8 passed`;
    - `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools\harness\f133_camera_column_check.ts` (133): expect `10 passed`.
  - **The current counts (29 Dec, on 133's seven commits):** the 31 in-process suites above at their counts, **340 checks, all passed**, and the five Node checks as above. `selftest.py` PASS and `tsc` exit 0 on the first six (the seventh changes a default, its harness and docs). `run_smoke.py` and `vigi_131_test.py` weren't run (they start servers). Before 133 it was 30 suites and 297 checks.
  - The 135 tests are `sec04`, `sec01`, `cor05`, `cor12`, `cor01` and `cor08`. All six fail or crash on `2f00309`, the code before 135.
  - COR-05 and COR-12 fake the simulators' HTTP client and send them to a dead port. The harness tripwire doesn't cover `localhost`, and `localhost:8000` is the live backend.
  - The review's fix plan asks every later prompt to add an in-process test for each finding it closes.
  - The 136, 142, 145 and 143 suites are on `main` since 19 Nov, and 147's and 147b's since 22 Nov. 148's Node check is on `main` since 27 Dec, and 149's two suites and two Node checks and 133's suite and Node check since 29 Dec. The reports have each suite's result on the code before the change.
  - `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\147b\run_suites.sh <export> <repo>` runs `selftest.py` and the 28 in-process suites one at a time, from inside the export, and prints each one's last result line. On 147b's code (20 Nov) and on 148's (`aabe57e`, 27 Dec), all 249 checks passed. (`skye-scratch\147\run_suites.sh` is 147's version, with 27 suites.) `skye-scratch\149\tools\lanes149.sh <commit> <results folder>` runs every in-process suite of a commit in 149's clone side by side, in just over a minute, but not `selftest.py`. `skye-scratch\133\tools\lanes133.sh <commit>` does the same for 133's clone, and `lanes133_low.sh <commit> <earlier suites.txt>` runs two lanes and waits when under 700 MB is free (about 3.5 minutes).
  - Since 136, `run_smoke.py`'s sweeper also raises `positioning_offline` for the seeded stale worker.
  - **Never pass `--backend-dir` to `selftest.py`:** its first argument is a scratch folder, and a runner once wrote a `--backend-dir/` folder into the repo root.

- **Run `run_smoke.py` with the repo's own harness against the export.** The export's copy of the driver reads `<export>/backend/.env`, which `vigi_131_test.py` leaves holding fake values, so the result is 46 × 401.
- **The launcher** sets `VIGI_DISCOVERY_INTERVAL_S=0`, `GO2RTC_CONFIG_PATH=<run_dir>/go2rtc.yaml` and `GO2RTC_API_URL` to a dead port unless the caller sets them. So no harness server multicasts on the LAN or touches the live go2rtc.
- **Opt-in switches:**
  - `HARNESS_FAKE_AUTH=1` (`harness-token:<uid>`);
  - `HARNESS_ENV_PATH` (a test `.env`).

## Environment quirks
- **This PC** (`D:\DOWNLOAD\Y3S2\FYP\SKYE`, since 19 Oct). Where it differs from the Intern-laptop notes below:
  - **Backend venv:** python.org Python 3.13.9, not uv 3.12. Brought up to `backend/requirements.txt` on 21 Oct (`google-genai` 2.22.0, pydantic 2.13.5; `pip check` clean). `google-generativeai` 0.7.2 is still installed. **Start the backend from the venv:** on 20 Nov a 09:58 start under the system Python failed on `from google import genai`, and the 10:02 start from the venv worked. On 22 Nov a 10:03:18 start failed on the same import, and the 10:03:45 start worked.
  - **Windows Update restarted this PC mid-test** at 14:50:52 on 21 Nov (the OS build went from 10.0.26200 to 10.0.26300), and nothing of SKYE ran again until the backend's next start at 17:35. Herman paused updates for the evening's rerun. Pause them before any long test.
  - **Node:** `D:\DOWNLOAD\node.exe` (v24.19.0). It's on PowerShell's PATH but not Git Bash's, so run `node`, `npx` and `tsc` from PowerShell.
  - **Firebase key:** `backend\serviceAccountKey.json` holds the key in use since 22 Oct (checked 3 Nov). An older, revoked key made `create_app()` retry Firestore for 300 s and then fail.
  - **go2rtc:** `tools/go2rtc/bin/` holds go2rtc 1.9.14 and ffmpeg 9.0.2, installed on 14 Nov from the official releases. The zip and exe SHA-256 match the values under "Live view".
  - **Outside the repo:** `D:\DOWNLOAD\Y3S2\FYP\skye-scratch\` holds `136\report.md`, `136\scan_env.py`, `136\venv-freeze-before.txt`, `142\report.md`, `142\live-check-findings.md`, `142\floormap-harness-results.md`, `142\camera-status\` (`stage.patch`, `msg.txt` and the 3 Nov reviews, for the camera-colour commit), `142\auth-fix\msg.txt`, `145\report.md`, `145\stages\` (145's stage patches and commit messages, and scratch scripts that print counts only), `143\report.md`, `143\branch-check.md`, `143\stages\` (143's patches, commit messages and copy scripts), `143\name_search.py` (the real floor and building names, read from Firestore; counts only) and `143\leak_scan.py` (addresses, MACs and key IDs; counts only), and `143\commit_scan.py` (a counts-only scan of a diff or a file for the real `.env` values, floor and building names, doc IDs, AP coordinates, MACs and addresses; it only reads Firestore and `.env`). `live-checks\combined.md` is the 19 Nov list with its results. There's no `skye-log-archive` here. **For 147:**
    - `147\report.md`: the report, with Herman's V5 entries and "V5 results, checked against the logs". Herman fills its blanks in his own editor, which once saved over a section Claude had added, so re-read it right before any edit.
    - `147\v5-results.md`: a copy of those results.
    - `147\replay\`: the 19 Nov slice and models, `real_replay.py`, `run_l23.sh`, `pick_logs.py`, `rssi_windows.py`, and `export-a635117` (a `git archive` of 147's code).
    - `147\evidence\`: V2–V5 evidence and traces, the two L1.3 reruns' replays and fix lists (`l13-rerun*-2026-11-20.txt`, `l13-walk*-fixes-2026-11-20.txt`), plus `v5_fixes.py`, `v5_track15.py` and `l13_walk.py`.
    - `147\sweep\`: the DIAGNOSE sweep for 147's revision, set up for 147b. It has:
      - the README, with every rule, case and result, how to rerun them, and how to check 147b's build;
      - `make_exports.sh`, which rebuilds three scratch copies from `a635117`:
        - `export-a635117\`, 147 as built;
        - `export-sweep\`, the rule from `SWEEP_*` variables;
        - `export-f5t60\`, which runs F5t60 with no variable set;
      - `patch_rule.py`, the rule engine and its six replacements;
      - `data\`, log slices of every case with a `MANIFEST.txt`, from `make_slices.py`;
      - `sweep_replay.py`, `run_grid.py`, `cases.py`, `analyse.py` and `compare.py`;
      - `check_f5t60.py`, the standalone model, and `validate.py`, every self-check;
      - `tools\`: `run_window.sh` with `real_replay.py`, `pick_logs.py`, `rssi_windows.py`, `v5_track15.py` and `l13_walk.py`;
      - `results\`: `summary.md`, `summary.csv`, every rule's runs and the self-checks.
    - `147\stages\`: 147's patches, commit messages, `copy147.py` and its staging copy.
    - `147\run_suites.sh`: every in-process suite, one at a time (see "Test harness").
    - **For 147b** (`147b\`; each folder's README has its commands). Every `data\` folder and `slice.log` holds raw log lines with device and floor IDs, so they stay out of the repo.
      - `147b\report.md`: the build, V1–V4, and V5's steps with Herman's entries;
      - `147b\v5\v5-results.md`: V5 checked against the logs, and STOP 3;
      - `147b\stages\` (the patches, messages and `copy147b.py`), `147b\tools\run_window.sh` (the log reader for 147b) and `147b\run_suites.sh`;
      - `147b\sweep2\`: the sweep after STOP 3, with `export-147b` and `export-a635117` (`git archive`s of 147b and 147), the engine, `check_f5t60.py` and the results;
      - `147b\side-by-side\`: the beacon test and both beacons' overnight stays;
      - `147b\worker-far-spot\`: the worker at the guard's spot, the L2 check and the L2 redo (`wfs_run.py`, `l2_redo.py`);
      - `147b\v13\`: v13's commit message and scan output;
      - `beacon-signal\`: the V5 night's beacon notes and timelines.
    - **Since then:** `148\report.md`; `139\` (the report, `tools\` with the replay engine, `data\` with real positions: private); `149\` (the report, `149.mbox`, `v15.mbox`, `tools\` and the clone); `133\` (the report, `133.mbox`, `133b-1-pad.mbox`, the rejected `133b-2-rule.mbox`, `v16.mbox`, `tools\` with `live_replay.py`, and the clone; `results\` is private); `139b\` (`v17.mbox` and a clone of `main`; nothing built yet).
  - **The `.env` scan** (PowerShell): `git diff origin/main...<branch> | backend\venv\Scripts\python.exe -I D:\DOWNLOAD\Y3S2\FYP\skye-scratch\136\scan_env.py .` prints key names only. In Git Bash, use forward slashes.
  - **Line endings:** `HANDOFF.md` is CRLF here (the Intern-laptop note below says LF). Check with `git ls-files --eol`.
  - **Logs:** backend logs split into 50 MB `.partNNN.log` files (about 75 minutes each on 16–17 Nov). The names are in UTC (`skye-YYYYMMDD-HHMMSS`), one file per process start or reload; local time is UTC+8. A directory listing can show a stale size for the file being written, so open the file to check it. Each position decision logs one `[MEMBERSHIP-128]` line (person, fresh APs, outcome, x, y), so man-down can be replayed offline (Open #31). A raised alert and a settings save's value aren't logged, and 145's restart-check line appears only for someone the process hasn't seen move (Open #39). The access log has the `PUT /settings/safety` calls and the alert calls (`/acknowledge`, `/feedback`).
  - **Claude in Chrome:** only with Herman's go-ahead (see "Working methodology"). The extension can open a new window, and a tab behind another window throttles timers, which spoils load timings.
- **Intern laptop (to 16 Oct):** the rest of this section, except where it says otherwise.
- **Shells:** PowerShell is primary; the Bash tool is Git Bash.
- **Python:**
  - **A plain `python` on this laptop is 3.14.7** (also `py`'s default). It can't install the backend's pinned `numpy` 2.1.3 or `scipy` 1.14.1, which have no 3.14 wheels: pip stops at numpy with `Unknown compiler(s)` (tested 16 Oct).
  - **`py` is the Python install manager** (26.4 on 16 Oct). `py -3.12` means `-V:PythonCore\3.12`, so it never selects uv's Pythons, registered or not, and there's no python.org 3.12 here. `py install 3.12` would add one (3.12.10); that's Herman's call.
  - **The backend venv is 3.12.13,** built on uv's own Python, and it has pip. Both ways to recreate it were tested on 16 Oct:
    - `& "$env:APPDATA\uv\python\cpython-3.12.13-windows-x86_64-none\python.exe" -m venv venv`, then `venv\Scripts\python.exe -m pip install -r requirements.txt`;
    - or `uv venv --python 3.12 venv`, then `uv pip install -r requirements.txt --python venv\Scripts\python.exe` (that venv has no pip).
  - On 16 Oct, 3.11.15 and 3.13.15 also installed everything and passed all 13 harness suites (`check_capture.py` needs 3.12+). They were scratch installs and have been removed.
  - `backend\venv\Scripts\python.exe` is a **uv trampoline**, so kill the PID a process reports for itself. The real interpreter is `%APPDATA%\uv\python\cpython-3.12-…`, and the firewall Allow rules are for it. The network profile is Public.
- **Line endings:**
  - `core.autocrlf=true` (system-wide). The working tree is mixed: on 16 Oct, 220 tracked files were CRLF and 40 were LF (HANDOFF.md among them; README.md is CRLF). `git archive` output is CRLF.
  - Keep each file's existing endings, and check with `git ls-files --eol <file>`.
  - **Git Bash `sed -i` strips the CRs** (re-add them with `sed -i 's/$/\r/'` or use the Edit tool).
  - Python's `read_text`/`write_text` also convert; use bytes.
- **Hashing in Git Bash:** `sha256sum` prefixes its output with `\` for paths containing backslashes. Compare with `cmp`, or cut carefully.
- **Bash tool:** a `\\` inside a heredoc can reach Python as `\`. For text containing escapes, use the Edit tool.
- **Claude Code safety checks:**
  - `rm -rf "$VAR/…"` and `Remove-Item "$X\…"` with variable paths are blocked. Use `"${VAR:?}"` or literal absolute paths.
  - A blocked command doesn't run at all.
  - Auto mode also blocks `git rm` of tracked files and deleting folders such as `node_modules` (14 Oct). Herman runs those himself.
- **Logs:**
  - `backend/logs/` captures are UTF-8; one file per backend process start. Nothing prunes `backend/logs`.
  - `tools/go2rtc/go2rtc.log` rotates at 10 MB.
- **Tools:**
  - `openssl` and `pdftotext` are in Git Bash.
  - Chrome 154 and Edge 154 are installed; headless Chrome is good for WebRTC checks (getStats) and for rendering previews to PNG.
  - `gh`, `gcloud` and `ffprobe` aren't installed (`gh` re-checked 16 Oct). The repo is public, so `curl https://api.github.com/repos/herman-1110/SKYE/pulls?state=all` reads PR state without a login.
- **Firebase:** the CLI is authenticated to the project; deploys need an explicit go-ahead. The laptop's backend used its own service-account key; an old leaked key is revoked. On this PC the key is the one under "This PC", and the CLI wasn't checked.
- **Identities:**
  - real beacons: `guard-001`, `worker-001`;
  - simulated: `sim-*`, `test-*`; the simulators also write a fake camera's heartbeat (`backend/services/simulation_*.py`).
- **Hardware:** three APs, two EAP660 HD and an EAP770 (their MACs are in Firestore and the heartbeats). Since 00:02 on 19 Nov all three are placed on the active floor, another floor of the same building as the old one, which was emptied and deactivated on 13 Nov. Since 142 several floors can be active.
- **Diagnostic scripts from 6–7 Oct** live in that session's scratchpad (`webrtc-diag/`, `e2e/`). They're useful as patterns:
  - a minimal RTSP client that logs NAL types and marker bits;
  - a headless-Chrome WebRTC stats page;
  - a scratch go2rtc on other ports.

  The scratchpad is temporary.

## Suggested first message in the new chat
"Continue from HANDOFF.md v17. Before anything else:
1. Run `git status`, `git log --oneline -20` and `git ls-remote --heads origin` fresh. The live tree is on `main`: 133 and HANDOFF v16 (`b5eaea5`), then the HANDOFF v17 commit. Tell me whether v17 is pushed. Change nothing in the live repo: you prepare an `.mbox` file in a clone, and I run `git am` and the pushes. Don't prune (keep `origin/claude/repo-review-r1fviz`).
2. Read "Prompt 139", "Prompt 147b", "Working methodology" and Open #11, #31, #39, #40, #43 and #44 here, and `skye-scratch\139\report.md` ("What 139b would change").
3. Check what's running (backend on :8000, `next dev` on :3000, go2rtc on :1984), this PC's network address and the free memory, and don't start, stop or restart my servers.

Then we go on with Prompt 139b (the calmer dot, against the flickering position on the map). I'll give you its prompt; build nothing before that. After 139b come 147c (man-down: the still beacon that got no red, Open #43), 151 (an AI uniform check on camera frames) and 150 (the collision warning), then 137, 144 (the movement log; its prompt file needs a refresh first), 138, 140 and 141. Leave `man_down_minutes` and `backend/encode.py` alone, keep secrets out of all output and addresses, MACs, document IDs, key IDs, AP coordinates and real names out of tracked files, no multi-agent workflows or subagents, and don't use my Chrome without asking; a browser test touches only test devices on an inactive floor."
