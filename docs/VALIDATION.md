# Validation report

The release passed **23 numerical and application-model tests**, the production TypeScript and Vite build, and the Playwright Chromium suite. Run `npm test`, `npm run build` and `npm run test:browser` from the application directory. The numerical suite runs directly against the TypeScript solver with Node’s built-in test runner. Values below were measured with Node 25.8.1 on macOS. Small differences across engines are expected.

## One-period returns

The test starts at the printed catalog state. The integrator independently advances 1,800 equal output intervals using the standard local tolerance of 10⁻¹¹. The state residual is the largest absolute component difference across all positions and velocities of all three **labeled** bodies after one period. No time fitting, symmetry transformation or permutation is applied.

| Configuration | State residual | Peak relative energy error | Peak momentum component drift | Peak angular momentum component drift | Accepted steps |
| --- | ---: | ---: | ---: | ---: | ---: |
| Figure Eight | 1.966e−11 | 4.030e−13 | 2.331e−15 | 8.216e−15 | 1,824 |
| Lagrange Triangle | 1.205e−14 | 1.538e−15 | 1.443e−15 | 1.776e−15 | 1,800 |
| Butterfly I | 3.271e−9 | 5.405e−10 | 2.065e−14 | 2.625e−13 | 6,689 |
| Yin–Yang I b | 1.016e−8 | 3.770e−10 | 1.821e−14 | 1.005e−12 | 7,022 |
| Goggles | 5.147e−9 | 4.994e−10 | 2.087e−14 | 1.209e−12 | 10,754 |
| Moth I | 2.566e−9 | 9.836e−11 | 4.552e−15 | 1.284e−12 | 5,018 |

Across the six integrations the maximum measured barycenter component displacement was 3.585e−14. Tests enforce residual < 5e−8, fractional energy drift < 1e−8, momentum drift < 1e−10, angular momentum drift < 1e−9 and barycenter drift < 1e−10. These limits describe one reference interval in the catalog’s normalized units. Unstable orbits can lose phase on subsequent cycles. A separate regression test perturbs velocities while preserving kinetic energy and verifies that the periodicity guard stops the run.

## Analytical and close-encounter checks

For a massless tracer about a unit mass with G = a = 1, the period is 2π. The test starts at apoapsis and compares against the analytic state at both periapsis and the return. The maximum errors below combine numerical values of position and velocity in these normalized units.

| Eccentricity | Periapsis error | Return error | Accepted steps |
| ---: | ---: | ---: | ---: |
| 0 | 1.639e−11 | 4.642e−11 | 333 |
| 0.65 | 2.274e−11 | 2.019e−11 | 467 |
| 0.975 | 3.029e−9 | 2.319e−10 | 838 |
| 0.999 | 1.884e−6 | 8.826e−9 | 1,238 |

For eccentricity 0.65, the successive return errors at tolerances 10⁻⁷, 10⁻⁹, 10⁻¹¹ and 10⁻¹³ were 5.862e−7, 1.517e−9, 2.019e−11 and 2.121e−13. Accuracy improved at each refinement. The 0.999 case illustrates why local tolerance and global state error are different quantities.

Further checks cover the analytic three-dimensional pair acceleration, the circular orbit of two finite masses with a drifting barycenter, zero tracer backreaction, rejection of coincident inputs, and a radial collision that stops at the last finite completed sample. The illustrative flyby passes 0.05 units from its companion and changes from negative to positive specific energy in the inertial frame.

## Reference frames, comparisons and discovery

- All five normalized Sun–Earth equilibrium points satisfied the rotating equilibrium equations within 10⁻¹². The maximum position component residual of the illustrative halo after one loop was 9.44e−14 AU in the rotating frame. This checks internal model consistency only. It does not validate an actual mission trajectory.
- Two seven-second Figure Eight runs at 30 and 144 display frames per second both reached sample 450 with bit-identical state arrays. All 12 catalog entries initialized and completed a reference interval with finite states.
- Identical Pythagorean starts stayed identical. With the first x-coordinate increased by 0.001, the RMS position separation reached about 1.334 length units at t = 44. Later paths can be tolerance-sensitive. The reference run was identical in the two comparisons.
- The seed and configuration tests cover repeatability, invalid inputs, the history cap and a 32-trial discovery regression. The top three trial scores were independently recomputed at tighter tolerance and compared with the survey estimates. This ranks numerical candidates. It does not certify periodicity.

## Browser verification

Playwright ran the production preview at 1440 × 900 and the portable file at 390 × 844 with reduced motion. Additional visual checks covered 1360 × 820, 1280 × 800, 1280 × 720 and 820 × 720.

The checks exercised pause, step, reset, speed, layer changes without state loss, reference frames, camera gestures and tracking, trails, labels, quality, diagnostics, fullscreen-style observation, PNG downloads, Atlas selection, L2 framing, scale changes, three-dimensional Lab edits, seed replay, invalid and valid JSON, local saves, worker search, the two Chaos layouts, perturbation, replay, and return to the previous system. The offline test also loaded embedded fonts, the mark and the inline worker. The final run reported no page or console errors.

Review led to a line-interpolated contour pass near the singularities, a darker surround for field labels, a separate mobile framing for the Laboratory, and a clean transition into the Atlas. A short 30-frame headless Chromium check at 1440 × 900 ran near the browser’s 60 Hz cadence for each layer. That is a local smoke test, not a guarantee across graphics hardware. Safari, Firefox and physical touch devices have not been verified.
