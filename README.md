# The Nature of Chaos

An interactive three-body observatory for a modern browser. All motion, including the paths in the Atlas, comes from numerical integration. The app runs locally without an account, server-side computation, telemetry or a network connection.

![Figure Eight in the Observatory](docs/observatory.png)

## Start here

Use Node.js 22.18+ or 24+ with npm. From the repository root, run the following.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite.

**For a portable copy**, run `npm run build` after installing dependencies, then open `dist/standalone.html` directly in a browser. The page embeds the fonts, application, search worker and artwork. Linked scientific papers require an internet connection. For dependable storage between sessions, use the same browser and local origin or export your configurations as JSON.

| Task | Command |
| --- | --- |
| Verify the physics, reference frames and search | `npm test` |
| Type-check and produce both release formats | `npm run build` |
| Inspect the built site on loopback | `npm run preview` |
| Install Chromium for the first browser test | `npx playwright install chromium` |
| Exercise the production site and offline file after building | `npm run test:browser` |
| Refresh the screenshots on macOS or Linux | `SCREENSHOTS=1 npm run test:browser` |
| Format the project | `npm run format` |

For future hosting, run the production build and serve the **contents** of `dist/` on a static host over HTTPS. Keep the asset paths intact. Vite uses relative paths, so a subdirectory works. The host should serve `.js` as JavaScript and allow blob workers for Discovery. The standalone file uses inline code and data URLs. The site has no backend, private keys, external runtime scripts or deployment automation. Nothing has been published.

## Four ways in

- **Observatory** opens on the Figure Eight. Select the title to switch systems. System details includes an explanation, initial coordinates and links to the papers. Drag to orbit, scroll or pinch to zoom, select a body to follow it, and double-click to reframe. See the entire Alpha Centauri hierarchy or all five Sun–Earth equilibria with **Camera → Whole system**.
- **Atlas** groups six periodic solutions, three astronomical systems, one spaceflight application and two numerical experiments. The thumbnails use short integrations. Their framing is independent of the live view. The Atlas suspends the active run while open.
- **Laboratory** edits inertial initial conditions. Switch between bodies, enter values and choose **Apply & run**. The adjacent reset restores the selected starting configuration. Playback reset replays the applied state. Generate repeats the same system for the same seed. Saved configurations live in the browser under Atlas → Saved. Saving again with the same name replaces that local entry. Export preserves the initial conditions, units and time scale, independent of playback time and camera.
- **Chaos** opens two synchronized versions of Burrau’s Pythagorean problem. Try 5×, then switch from Split to Overlay. The amber system is the reference. The blue copy receives the specified displacement along the first body’s x-axis. Select RMS separation to interpret the log plot. Changing the offset restarts both integrations. Leaving Chaos restores the previous observation.

For an experiment with no catalog counterpart, expand **Orbital discovery** below the seed in the Laboratory. A worker tests 128 symmetric starts and ranks up to three bounded candidates by how nearly the complete state returns. Select a result, press play, and give it a name to keep it. These candidates have no claim of periodicity.

| Shortcut | Effect | Shortcut | Effect |
| --- | --- | --- | --- |
| Space | Play or pause | R | Reset |
| . | Advance one sample | [ and ] | Change time scale |
| V | Cycle through the four layers | D | Diagnostics |
| C | Camera and tracking | S | Save the rendered scene as PNG |
| H | Hide or reveal controls | ? | Shortcuts |
| Esc | Close panel or return | | |

## Architecture and design

| Location | Responsibility |
| --- | --- |
| `src/physics/gravity.ts` | Packed Cartesian states, inverse-square forces and inertial invariants for arbitrary particle counts |
| `src/physics/integrator.ts` | Adaptive Dormand–Prince 5(4), encounter time limits and rejected steps |
| `src/physics/simulation.ts` | Equal-time output, bounded histories, paired runs, drift guards and deterministic replay |
| `src/physics/frames.ts` | Coordinate transforms and restricted-model equilibrium points |
| `src/physics/search.ts` and worker | Seeded numerical survey, independent of playback |
| `src/data/` | Source-linked catalog, conversion of astronomical elements, validation and persistence |
| `src/render/` | Camera, 3D projection, surface shading, procedural sky, trails and field layers |
| `src/session.ts`, `src/main.tsx`, `src/ui/` | Session state, animation clock, interaction and React controls |
| `tests/`, `scripts/` | Numerical and browser tests, offline packaging and license collection |

The engine uses double precision and has no DOM dependency. Its pair loop is quadratic in body count. The interface and discovery survey specialize in triples. A fixed simulation clock feeds an adaptive solver. A missed frame never changes the force law. Two ring buffers store at most 3,600 states each, and the divergence series is decimated after 1,200 points.

The renderer uses a 3D orthographic camera with Canvas 2D compositing. This keeps projected distances readable and runs without a dedicated GPU. A ray–sphere intersection supplies normals for procedural photospheres, limb shading and lit planets. Cached surface samples, additive coronas, a generated dust field and two depths of stars create the scene. The markers and their light are illustrative. They never change positions. The four visualization layers share the same live state. Eco mode cuts pixel density, limits refresh, and omits trail particles. Reduced motion starts paused and removes decorative transitions. PNG capture excludes the interface.

Read [Scientific models and sources](docs/SCIENCE.md) for equations, conventions, units, assumptions and references. [Validation](docs/VALIDATION.md) records the tests and measured numerical errors. Dependency licenses are in [THIRD-PARTY-NOTICES](public/THIRD-PARTY-NOTICES.txt).

## Limits and next work

This release models Newtonian point particles in isolation. It excludes tides, relativity, drag, collisions with finite surfaces, propulsion and stellar evolution. Astronomical presets use illustrative phases. They cannot predict the sky or plan a flight. A close encounter can require many small steps, and unstable solutions can amplify input rounding even at excellent energy conservation. The application reports unresolved steps and excessive drift. Evaluate long chaotic runs at multiple tolerances.

The browser tests cover Chromium on desktop and a phone-sized viewport. Touch hardware and other browser engines need further testing. A useful next extension would add encounter regularization and compare much longer integrations against an independent higher-order solver. Direct vector dragging, full 3D volume slices and date-specific ephemeris imports are possible extensions. Numeric editing currently provides all six state coordinates for each body.

## Gallery

[Atlas](docs/atlas.png) · [Laboratory](docs/laboratory.png) · [Chaos](docs/chaos.png) · [Potential](docs/potential.png) · [Sun–Earth L2](docs/webb.png) · [Mobile](docs/mobile.png)
