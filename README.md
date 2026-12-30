# StationIQ

A local incident desk for HackSmart 2.0, Track 3 [Station Back in Service](https://spaces.geekroom.co.in/hackathons/hacksmart-2#themes). All stations, readings, people, journeys and time are simulated. No external calls, real dispatch, equipment control or operational safety certification.

## Run

Node.js 20+ with npm. No install, keys or build needed.

```sh
cd ~/Projects/StationIQ
npm start
```

Open http://127.0.0.1:4317/ on the same computer. Stop with Ctrl+C. If the temporary desktop demo is already running, use the existing address or stop it with `systemctl --user stop stationiq-demo` before starting another copy. Restart after editing assets because the server caches them at startup.

## Two-minute walkthrough

1. Select Sector 14. Compare the remote report with the reporting count. Choose **Report matches**. **Cannot confirm** instead escalates to a safety specialist.
2. Review the fastest available qualified technician and approve assignment. Review the split of seven drivers across three sites. Approve the plan.
3. Simulate two healthy samples and record technician sign-off. Choose **Delay feed** to see closure disappear. Repeat both readings and sign-off, approve closure and inspect the activity log.
4. Try Palam Vihar for immediate safety escalation, Civil Lines for partner verification or Sector 56 for zero eligible capacity. Reset case clears only that case and its history after confirmation.

## Design and acceptance checks

The loopback server serves a fixed list of assets. The browser replays a localStorage command history for each independent case. The same pure functions power the UI and tests. The clock starts at 09:00 IST and advances only on actions. A regular action takes ten synthetic seconds, a healthy sample takes at least thirty and waits for simulated technician arrival when assigned.

| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Explain faults and uncertainty | fixtures.js seeds eight cases. engine.js evaluates safety first, then freshness, missing values and charger count. | Alarm overrides stale data. Missing readings fail closed. |
| Guide and escalate | Remote screen observations only. Power, battery, charge failure and conflicting supply signals bypass partner checks. Explicit approval selects the fastest available qualified technician. | Safety and no-availability tests in engine.test.js |
| Protect drivers | Filter unavailable, stale or full sites. Subtract queues, fill by distance and hold unmet demand for review. | Capacity, stale-site and no-alternate assertions |
| Verify recovery | Two consecutive simulated healthy samples with six chargers, supply, charging, zero failures, cleared alert and successful swap. Latest age ≤120 s. Technician sign-off required unless the delayed feed was confirmed by partner. Separate closure approval. | All eight guarded paths, delay and relapse tests |
| Replay and audit | app.js renders allowed actions, assigned technician, evidence, results and timestamped events. | browser.cjs checks refresh, reset, approval gates and both viewport sizes |

## Reproduce

```sh
npm test
npm run evaluate
# Optional browser checks with the demo running and Playwright installed
npm run browser
```

Verified with Node 26.13.1 and Playwright 1.62.1 in headless Chromium at 1440×960 and 390×844. All 13 engine tests and 16 browser case runs passed. Browser tests use isolated sessions. On a fresh developer machine install optional tooling with `npm install --no-save --package-lock=false playwright@1.62.1` and `npx playwright install chromium`.

**Synthetic replay** across eight independent snapshots with 47 drivers. A hypothetical manual desk assigns only to the nearest eligible site and holds the rest, covering 20/47. The multi-site policy proposes slots for 38/47 and holds nine. Both use identical eligibility and queue rules. This comparison isolates the effect of allowing multiple destinations. It provides no evidence of real Battery Smart performance, completed journeys, human response time or downtime saved.

## Boundaries and next steps

Cases do not compete for network inventory. Distances and travel times are fixed. Healthy samples are operator-triggered fixtures. Sign-offs are role simulations and the local log is editable. A real pilot would need validated telemetry adapters, approved safety procedures, authenticated roles, durable event storage, concurrent reservations and evaluation on representative incident histories.

## Interactive tour (v0.2)

[Open the public simulator](https://stationiq-hacksmart-demo.embarko.app). Select **Run simulation** for a separate Sector 14 walkthrough. The healthy station experiences a simulated fault. Confirm the partner report, approve the technician and driver plan, and watch two simulated readings arrive. Record technician verification, approve closure and inspect the impact report. Exit demo restores saved progress.

- Operations, Partner, Technician and Driver are switchable viewpoints on one browser session, without real accounts or cross-device synchronization. Partner prompts support Hindi and English.
- visuals.js draws the schematic station network and rack. Distances come from fixtures. Map positions, technician movement and per-bay charge percentages are illustrative. A stale site is unavailable to routing. Network readiness counts eligible alternates plus the original site after verified closure.
- views.js presents the role controls, explanation timeline and elapsed incident times. Chart time is simulated, including the wait for technician arrival. Elapsed time to closure is a proxy for disruption. No real recovery time improvement is claimed.
- browser.cjs also tests theme switching, map and bay selection, the guided flow through all roles, Hindi prompts, automatic samples, impact reporting and preservation of prior state. Run against the hosted build with `DEMO_URL=https://stationiq-hacksmart-demo.embarko.app npm run browser`.
