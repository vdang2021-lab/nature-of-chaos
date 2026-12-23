# Scientific models and sources

## What is integrated

The general problem lets all three masses accelerate each other. Every body carries three inertial coordinates and three velocity components. For a pair with separation vector **d** = **r**ⱼ − **r**ᵢ, the solver adds G mⱼ **d** / |**d**|³ to the acceleration of i and subtracts G mᵢ **d** / |**d**|³ from that of j. Each unordered pair is visited once. A particle of mass zero feels the other bodies but has no backreaction. With two massive bodies in a circular orbit this gives the circular restricted problem.

The implementation follows the [Newtonian N-body equations and first integrals](https://www.d.umn.edu/~mhampton/DynSys/Mechanics/). The [JPL periodic orbit database](https://ssd.jpl.nasa.gov/tools/periodic_orbits.html) describes the restricted formulation. The integrator always works in inertial coordinates, including for the L2 case. A moving display frame never introduces new forces into that integration.

The diagnostic quantities below are calculated from the inertial state.

| Quantity | Definition |
| --- | --- |
| Barycenter | **R** = Σ mᵢ **r**ᵢ / Σ mᵢ |
| Linear momentum | **P** = Σ mᵢ **v**ᵢ |
| Angular momentum about the inertial origin | **L** = Σ mᵢ (**r**ᵢ × **v**ᵢ) |
| Energy | E = Σ mᵢ \|**v**ᵢ\|² / 2 − Σᵢ<ⱼ G mᵢ mⱼ / rᵢⱼ |
| Relative energy drift | \|E − E₀\| / \|E₀\|, undefined for zero starting energy |

Energy, **P** and **L** are conserved in the isolated model. **R** moves uniformly. The interface shows the magnitudes of the momentum vectors. For a restricted model these diagnostics describe only the massive pair. The L2 regression test independently checks the tracer’s return in rotating coordinates.

## Numerical design

The solver uses an embedded Dormand–Prince 5(4) pair. See [Dormand and Prince, 1980](https://doi.org/10.1016/0771-050X%2880%2990013-3) and the [RK45 reference](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.RK45.html). The fifth-order state advances the trajectory. Its difference from a fourth-order estimate controls local error. Per component the scale is tolerance × (0.001 + max of the old and trial absolute values). The largest normalized error must be at most one. The controller uses a 0.92 safety factor and limits each step multiplier to 0.1 through 5.

Fixed-step symplectic methods are valuable for long integrations of well-separated orbits. A family like Yin–Yang also contains rapid close encounters. Adaptive steps let a single small solver cover both regimes. [REBOUND’s integrator overview](https://rebound.hanno-rein.de/) and [discussion of close encounters](https://rebound.hanno-rein.de/ipython_examples/CloseEncounters/) informed this choice. The implementation here is independent. It makes no claim of matching the long-time performance or order of REBOUND’s IAS15.

- The step also stays below 0.16 times the shortest pairwise free-fall scale √(r³ / G(mᵢ + mⱼ)) and crossing time r / |Δ**v**|.
- Point forces are unsoftened. There are no merges, rebounds or radius-based impacts. Coincidence, a nonfinite estimate, more than 3,000 trials within one output interval, or an internal step below 10⁻¹³ of that interval stops the run. The displayed state rolls back to the last completed sample. An energy change greater than 3 × 10⁻⁵ (K₀ + |U₀|) also stops the run. These are operational guards, not error proofs.
- The regular output interval is one reference interval divided by 1,800. For a periodic solution that interval is one period. Elsewhere it is a convenient viewing duration. A clock accumulates real elapsed time scaled by playback speed. The per-frame budget is 150 output samples with credit carried forward. Playback defers work under load and suspends when the tab is hidden. Changing the tolerance affects future steps. Restart for a complete run at one tolerance.
- The opening trails for periodic and astronomical systems come from a separate backwards integration from the listed epoch. Live dynamics begin at zero. The display joins output samples with line segments. It can miss the detailed curvature or minimum distance of a fast encounter even when smaller solver steps resolve it. The closest-pair readout is instantaneous.
- At each catalog period in a single run, the solver checks every labeled position and velocity component against its start. A difference above 0.001 in model units pauses the run. There is no forced recurrence. Energy conservation alone does not guarantee the right phase.

## Periodic atlas

For the five tabulated orbits below G = 1, each mass is 1 and the starting positions are (−1, 0), (1, 0), (0, 0). The velocities are (u, v), (u, v), (−2u, −2v). All z components are zero. These are the printed values in [Li and Liao, supplementary tables S.I, S.XVII, S.XXI and S.XXV](https://arxiv.org/pdf/1705.00527). Finite decimal inputs yield approximate returns.

| Solution | u | v | Period in TU |
| --- | ---: | ---: | ---: |
| Figure Eight | 0.3471168881 | 0.5327249454 | 6.3259139829 |
| Butterfly I | 0.3068934205 | 0.1255065670 | 6.2346748391 |
| Yin–Yang I b | 0.2827020949 | 0.3272089716 | 10.9633031497 |
| Goggles | 0.0833000718 | 0.1278892555 | 10.4648495256 |
| Moth I | 0.4644451728 | 0.3960600146 | 14.8943051743 |

[Moore’s numerical work](https://doi.org/10.1103/PhysRevLett.70.3675) preceded the [Chenciner–Montgomery existence proof](https://arxiv.org/abs/math/0011268). In the Figure Eight choreography, the bodies traverse a common path with one-third period time shifts. The other four named families follow the [Šuvakov and Dmitrašinović catalog](https://arxiv.org/abs/1303.0181). A short numerical return is evidence of agreement with a published state. It cannot prove exact periodicity or long-time stability.

The sixth solution uses [Lagrange’s equilateral central configuration](https://www.scholarpedia.org/article/Central_configurations). Three unit masses lie on the unit circle 120° apart. With side length a = √3 and total mass M = 3, ω² = GM/a³. The velocity is ω(−y, x, 0). The equal-mass solution is unstable to errors that break the symmetry.

## Astronomical atlas

Distances use AU, time uses Julian years and masses are in solar units. [JPL’s DE440 parameters](https://ssd.jpl.nasa.gov/astro_par.html) give GM in km³/s² for the Sun (132712440041.279419), Earth (398600.435507) and Moon (4902.800118). Divide by solar GM for mass ratios. One AU is 149597870.7 km, and one Julian year is 365.25 days of 86400 seconds. The scaled gravitational constant follows from solar GM. Representative physical radii use 695700 km for the Sun, 6371 km for Earth, 1737.4 km for the Moon and 71492 km for Jupiter’s equatorial radius.

The starts below illustrate dynamics without specifying an observing epoch. Relative Cartesian states at an apsis use r = a(1 ∓ e) and the vis-viva speed √(GM(2/r − 1/a)). Hierarchies use an inner binary and an outer orbit about its center of mass. The complete state is then translated and boosted to the common barycenter. The subsequent integration includes every massive pair.

| System | What was adopted | What was chosen for the exhibit |
| --- | --- | --- |
| Sun, Earth and Moon | [NASA lunar elements](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html), a = 384400 km, e = 0.0549, inclination ≈ 5.145° | Earth–Moon barycenter on a 1 AU circle, Moon at perigee. The Sun’s differential pull perturbs the geocentric lunar orbit. Start in Earth’s translating frame. |
| Kepler-16 | [Doyle et al.](https://arxiv.org/abs/1109.3432) and [Georgakarakos and Eggl](https://doi.org/10.1088/0004-637X/802/2/94). Stellar masses 0.6897 and 0.20255, planet ≈ 0.000318. Binary (a, e) = (0.22431, 0.15944), planet (0.7048, 0.00685). | Coplanar periapses with selected orientations. The measured small mutual inclination is omitted. |
| Alpha Centauri | [Inner binary orbit](https://www.aanda.org/articles/aa/pdf/2016/10/aa29201-16.pdf) and [Kervella et al., tables 1 and 3](https://arxiv.org/pdf/1611.03495). Stellar masses 1.1055, 0.9373, 0.1221. Inner (a, e) ≈ (23.545, 0.5208), outer ≈ (8700, 0.50). | Inner periapsis, outer apoapsis, relative tilt 30°. Proxima’s outer orbit is uncertain. The inner view follows the binary barycenter. Whole system shows the true distance contrast. |
| Sun–Earth L2 | DE440 mass ratio and [JPL’s rotating coordinates](https://ssd-api.jpl.nasa.gov/doc/periodic_orbits.html). [NASA describes Webb’s orbit and station-keeping](https://science.nasa.gov/mission/webb/orbit/). | Sun and Earth separated by 1 AU on circular orbits, tracer of zero mass. The example halo is a computed solution of this model. It does not reproduce Webb’s flight history. |

### The L2 example

In normalized units μ = mEarth / (mSun + mEarth), and the primaries are at −μ and 1 − μ on the rotating x-axis. L1, L2 and L3 are found by bisection on the three intervals of the collinear force balance. L4 and L5 are the other vertices of equilateral triangles. These locations have no mass. A body fixed there in the circular rotating frame has the acceleration required to co-rotate.

The illustrative initial halo state comes from a symmetry shooting calculation. Fix z = 0.0015 AU and start at y = vₓ = v_z = 0. Adjust x, rotating vᵧ and half-period to satisfy y = vₓ = v_z = 0 at the next symmetry crossing. The resulting x is 1.011206508807145, with rotating vᵧ = −0.0092445560990953 in normalized units. The inertial y velocity is n(x + vᵧ), with n = √(G(mSun + mEarth)) at unit separation. The reference period is 3.10032095152968/n years. L2 lies near x = 1.01003411642221. This orbit is unstable. The example lacks maneuvers, radiation pressure and the Moon, so deviations can grow until the probe leaves the local view.

## Experiments and interpretation

**Pythagorean Triple.** The [Szebehely and Peters benchmark](https://adsabs.harvard.edu/pdf/1967AJ.....72..876S) starts three masses 3, 4 and 5 at (1, 3), (−2, −1), (1, −1), all at rest. Energy exchanged through repeated encounters can leave a binary and an escaping single star. The late path is particularly sensitive to errors.

**Gravity Assist.** This is a constructed encounter illustrating [NASA’s flyby explanation](https://science.nasa.gov/learn/basics-of-space-flight/primer/). The primary has mass 1. A companion of mass 0.02 starts on a unit circular separation. A tracer passes 0.05 behind it with relative velocity (1.46, 0, 0). The initial state is integrated backwards by 0.72 TU. Bending the velocity in the moving companion frame changes the traveler’s inertial energy. This model keeps the primaries independent of the massless tracer.

**Chaos.** Two independent adaptive solutions arrive at the same sample times. The plotted distance is √(Σᵢ |**r**ᵢᴬ − **r**ᵢᴮ|² / 3) in inertial coordinates, including any barycenter displacement. The graph uses log₁₀ with a 10⁻¹⁶ plot floor. Neither the readout nor the physics is floored. A finite-time separation is not a Lyapunov exponent. Try several tolerances and perturbations to distinguish dynamical growth from numerical sensitivity.

**Discovery.** The worker samples 128 symmetric unit-mass collinear starts with u in [0.08, 0.62) and v in [0.08, 0.59). It integrates to 16 TU with tolerance 5 × 10⁻⁹. At intervals of 0.05 TU it rejects sampled separation below 0.002, radius above 3.5, absolute energy drift above 2 × 10⁻⁶, an unresolved step or a trial exceeding 25,000 accepted steps. From 3 to 16 TU it minimizes the RMS per body of the six-component state difference in model units. Scores combine normalized position and velocity equally. The three best survivors are suggestions for further work. The sampling grid can miss events between samples. A bounded finite window is no guarantee of future boundedness.

## Reading the display

- The four frames use fixed inertial axes, a translating barycenter, a translating selected body, or a barycenter with the projected line from the first body to the second held along +x. The last is a rotation about z. It can change rate in a general triple. Each history sample uses its own frame transformation. Camera following only changes the view center.
- The potential map samples Φ = −Σ G mᵢ / rᵢ on the selected frame’s z = 0 plane. It includes each mass’s height. Contours are spaced in log magnitude with local contrast adjustment and interpolated between grid points. Their colors are relative to the displayed scale. This is the Newtonian gravitational potential. It excludes centrifugal potential and does not represent relativistic curvature.
- Field arrows point along the in-plane components of −∇Φ. Length is normalized. Brightness is a qualitative cue. Neither rotating-frame inertial forces nor out-of-plane components appear in the arrows. In an edge-on view the slice projects into a line.
- Enhanced sizes, colors, photosphere texture, bloom, dust, trail thickness and background stars are visual choices. Astronomical systems offer physical radii in the celestial layer. Point markers remain visible for probes. Positions never use a nonlinear distance scale.
