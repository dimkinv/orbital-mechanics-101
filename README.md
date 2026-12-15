# Orbital Mechanics 101

The title opens the deck. Advance to the mystery machine and drag to rotate it.
Advance for an exploded view of the machine. Advance again to reassemble it
and reveal the answer, then continue to the rocket. Advance once to launch
straight up and pause in space. Step back once to reset the launch.
On Newton’s cannonball slide, use Launch or the right arrow four times.
The first three paths end at Earth. The fourth loops until you leave or
press Reset. Reduced motion shows the completed paths without animating.
On “The Complicated Truth”, click Launch or advance to watch the gravity turn.
Replay restarts the flight. The gold climb and cyan orbit are illustrative.
On “How it all began”, launch from Baikonur to reveal Sputnik 1 and its
tracking panel. The satellite is enlarged for visibility. Historical references
are in the slide notes.

In “We’ve Come a Long Way”, advance through eight launch vehicles or use
the Height and LEO payload buttons to jump to the full lineup. Select a
rocket or its label for details. Restart returns to Sputnik. See
[comparison sources](LINEUP.md) for the figures and assumptions.

## Kepler’s laws

Advance from the lineup to Kepler’s portrait. Use the action buttons or
the arrow keys to reveal the observations, circle and three laws. Solar
System and Earth Orbit share the same orbital phase. The portrait comes
from slide 8 of the original deck. The plotted Mars observations are
illustrative and exaggerated.

- **Ellipses** — Drag the eccentricity slider or try the three presets.
- **Equal areas** — Sweep near and far, then compare. Each sector spans
  10% of one period. For visibility, eccentricities below 0.15 open this
  demo at 0.6. The example semi-major axes are 1 AU and 80,000 km.
- **Harmonies** — Start the race and let the outer body complete one lap.
  Drag any ring to change its radius and restart. Laps count completed
  revolutions. Reset restores the 1:2:4 radius ratio.

The diagrams use ideal two-body orbits, enlarged bodies and compressed
time. Solar periods use years and AU. Satellite radii are measured from
Earth’s center. See [NASA’s overview](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/)
and [JPL’s gravitational parameters](https://ssd.jpl.nasa.gov/astro_par.html).
Press S for speaker notes.

## Key orbital elements

- **Periapsis and apoapsis** — Advance twice to pause at the closest and
  farthest points. Advance again to edit. Drag either handle horizontally
  or focus it and use the arrow keys (hold Shift for larger steps).
  **Circularize** averages the two altitudes, keeping the period constant.
  **Edit again** restores the previous ellipse.
- **Inclination** — Drag the scene to rotate it. Use the slider or a preset,
  then advance to show the ground track. Try 4× or 10× speed to compare
  successive passes. Changing the angle starts a new track. When paused,
  a new track previews two orbits. **Reset view** restores the camera.

The inclination demo uses a circular orbit at 550 km and exaggerates its
height for visibility. The presets illustrate angles only. Earth rotates
under the orbit, and the model omits precession.

## Which orbit fits the mission?

On slide 15, click a mission or use the arrow keys to step through the five
examples. Drag the scene to rotate it. Pause to compare the orbital planes.
In GEO, toggle **Follow Earth** to see why a fixed TV dish works.

Each view uses its own scale and accelerated clock. The altitude and period
describe the example spacecraft, not the entire orbit category. The GPS
view shows a simplified baseline constellation. The colored footprints
illustrate where the spacecraft points.

| Mission | Teaching point | Reference |
| --- | --- | --- |
| International Space Station | A low orbit makes resupply easier. | [ESA orbit types](https://www.esa.int/Enabling_Support/Space_Transportation/Types_of_orbits) · [NASA station facts](https://science.nasa.gov/earth/earth-observatory/human-spaceflight-factsheet/) |
| NOAA-20 | Earth rotates under a near-polar orbit, bringing new areas into view. | [NOAA weather satellites](https://www.nesdis.noaa.gov/our-satellites/currently-flying/joint-polar-satellite-system) · [WMO orbital data](https://space.oscar.wmo.int/satellites/view/noaa_20) |
| GPS | Six orbital planes put multiple satellites in view around the world. | [GPS space segment](https://www.gps.gov/space-segment) |
| Satellite TV | A geostationary satellite stays over one point on the equator. | [ESA geostationary orbit](https://www.esa.int/Enabling_Support/Space_Transportation/Types_of_orbits) |
| Arctic radio | A Molniya satellite spends much of its orbit near northern apoapsis. | [NASA orbit catalog](https://science.nasa.gov/earth/earth-observatory/catalog-of-earth-satellite-orbits/) |

## Prograde vs. retrograde

On slide 16, ask which rocket needs more fuel. Click **Launch both** or
advance to compare due-east and due-west launches from the equator.
White arrows show Earth's spin. For equal orbital speeds, the idealized
horizontal velocity changes differ by twice the equatorial rotation speed,
about 930 m/s. The comparison omits gravity and drag losses.
See [NASA's launch guide](https://science.nasa.gov/learn/basics-of-space-flight/chapter14-1/).

Choose **Why retrograde?** to show a separate example.
[Landsat 8](https://science.nasa.gov/mission/landsat-8/) uses a near-polar,
Sun-synchronous orbit for consistent lighting. Reset returns to the pads.

## Why does Israel launch west?

On slide 17, ask students what lies east and west of Palmahim. Click
**Launch** or advance to see an Ofeq satellite separate from its rocket.
The globe stays fixed throughout the demonstration. The dashed line and
dot show the orbit and satellite on the far side of Earth. Use **Replay**
to watch again or **Reset** to hide the explanation.

The launch direction follows the [Israel Space Agency’s account](https://e.space.gov.il/node/131072).
The flight and the vehicles are illustrative. This view uses NASA Earth
Observatory’s [Blue Marble Next Generation with topography](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/)
for September 2004, embedded in `vendor/blue-marble.js` for local playback.
The other globe views use public-domain [Natural Earth land outlines](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/),
stored as a canvas path in `vendor/earth-land.js` for local previews.

## Thrust and specific impulse

On slide 18, predict which engine pushes harder and click **Fire both
engines**. Advance to compare specific impulse, then choose **Try 1 kg
each** to compare total impulse and ideal burn time. The arrow keys also
move through these steps.

The diagram uses rounded vacuum figures for a [Shuttle main engine](https://www.nasa.gov/history/rogersrep/v2appk.htm)
and the [NSTAR ion engine](https://ntrs.nasa.gov/api/citations/20040033933/downloads/20040033933.pdf)
flown on [Deep Space 1](https://science.nasa.gov/mission/deep-space-1/).
At constant thrust, total impulse equals thrust times duration. For the
same propellant mass, it scales directly with [specific impulse](https://science.nasa.gov/learn/basics-of-space-flight/chapter3-2/).
The calculation assumes steady operation and excludes startup and shutdown.
Engine sizes and exhaust brightness are illustrative.

## The tyranny of the rocket equation

On slide 19, set payload, fuel plus oxidizer, and gravity. Predict the
outcome, then click **Run simulation** or advance once. Changing a slider
returns the rocket to the pad. **Reset** restores the starting settings.

Try these experiments with a 12 tonne payload.

| Propellant | Gravity | Model outcome |
| --- | --- | --- |
| 150 t | 1 g | Runs out of propellant |
| 475 t | 1 g | Reaches the 400 km orbit |
| 475 t | 1.5 g | Lifts off but falls short of orbit |
| 515 t | 1.5 g | Too heavy to lift off |

The last two runs isolate the extra weight of propellant. The model checks
whether thrust exceeds initial weight, then uses [the rocket equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/ideal-rocket-equation/)
for each stage. It subtracts propellant as it burns and discards the spent
booster at separation. The burn stops when the target Δv is reached.

The [Falcon 9](https://www.spacex.com/vehicles/falcon-9/) model uses
7,607 kN for nine Merlin 1Ds and 981 kN for one Merlin Vacuum. The assumed
specific impulses are 282 s and 348 s, based on [Merlin 1D test data](https://www.sjsu.edu/ae/docs/project-thesis/Anton%20Kulinich-S24.pdf)
and [published Falcon 9 estimates](https://sma.nasa.gov/LaunchVehicle/assets/spacex-falcon-9-v1.2-data-sheet.pdf).
Stage dry masses are rounded to 25 t and 4 t. Propellant is divided
between the stages in a fixed 410 to 105 ratio.

The gravity slider varies planetary mass at fixed radius. The target uses
an ideal two-impulse transfer from rest on a nonrotating planet with an
illustrative ascent loss allowance of 1.35 km/s at Earth gravity, scaled
with the square root of relative gravity. Standard gravity in the specific
impulse conversion stays fixed. This classroom estimate uses constant
engine ratings, no recovery reserves, schematic paths and compressed time.
It does not predict actual Falcon 9 mission performance.

## Demo Time

Slide 20 is a static title slide for the live rocket demo. Press the left
arrow to return to the simulator.

<details>
<summary>Launchpad artwork and generation prompt</summary>

The built-in image generator created [demo-launch.png](demo-launch.png)
with the following prompt.

> Create a cinematic 16:9 widescreen background photograph for an orbital mechanics classroom presentation. No text. A towering white civilian space launch rocket with black accents at ignition beside an intricate industrial launch tower on the RIGHT THIRD of frame, full rocket visible from nose at 12% frame height to brilliant engine light at 78%. The left 55% is quiet deep midnight navy starry sky for typography. Dramatic low angle, icy cyan floodlights, glowing amber exhaust lighting billowing clouds of steam across the bottom edge. Photoreal aerospace editorial photography. No logos, lettering, people, labels or watermarks.

</details>

## 30 years of orbital launches

Slide 21 shows worldwide orbital launch attempts for 1996–2025. Hover over
or tap a bar to inspect a year. Keyboard users can focus the graph with Tab,
then use the arrow keys, Home or End. Press Tab again to leave the graph.

The chart uses the annual worldwide totals from [Jonathan McDowell’s launch statistics](https://planet4589.org/space/stats/launches.html).
The [attempts](https://planet4589.org/space/stats/out/tab1a.txt) and
[launches reaching orbit](https://planet4589.org/space/stats/out/tab1b.txt)
are stored locally in `launch-history.js`. Their difference matches the
[failures to orbit](https://planet4589.org/space/stats/out/tab1c.txt) for
each year. A launch carrying multiple satellites counts once. Reaching
orbit does not guarantee full mission success.

## Entities in space

Slide 22 (`#/entities`) opens with Earth alone. Each switch reveals its
population and count while enabled. Drag to change the viewing angle, scroll to zoom, or pause the
motion. The counter shows the number of points submitted to WebGL.
Each object gets one point, even in the full cloud.

[ESA’s statistics for 17 November 2026](https://sdup.esoc.esa.int/discosweb/statistics/)
give about 47,600 tracked objects and 15,700 active satellites. The difference
of 31,900 approximates the tracked debris population, including defunct
satellites. The small debris layer uses the February 2026 MASTER-8 estimate
of 1.5 million pieces larger than 1 cm and up to 10 cm. The layers can overlap
because some small debris is trackable. Smaller fragments are omitted.

`entities.js` generates illustrative orbit distributions and advances them
on the GPU. Orbital periods depend on altitude. Distances are compressed,
dot sizes are exaggerated and positions are simulated.

## Thank you

Slide 23 (`#/thank-you`) closes the deck with a light orbiting the title
above Earth's sunrise. The animation respects reduced motion. Press the
left arrow to return to the previous slide.

<details>
<summary>Closing image</summary>

The built-in image generator created [orbital-sunrise.png](orbital-sunrise.png)
with the following prompt.

> Create a wide 16:9 cinematic space photograph for a presentation background, edge to edge. View from orbit of the night side of Earth curving across the LOWER THIRD, at the instant of sunrise. Very low composition: the curved horizon peaks in the middle at 68 percent from the top and curves down to 88 percent at each edge. At the exact center of the horizon the first small, intensely luminous white-gold sun peeks through a razor thin tangerine atmospheric layer, transitioning to a rich electric blue atmospheric rim running across the entire planet. Deep blue textured clouds, dark seas, and delicate intricate tiny amber lights of coastal cities seen from orbit in the foreground at the bottom. Breathtaking but restrained, photographic realism. The entire upper 60 percent must be quiet, near-black midnight navy negative space sprinkled with subtle tiny pinprick stars. Very faint indigo interstellar dust only at the edges. No large objects in the sky. No typography, text, graphics, trails, lines, planets other than Earth, moon, spacecraft, people, logos or watermarks. Keep sun flare minimal.

</details>

## Local preview

Add slides as
`<section>` elements inside `.slides` in `index.html`. Presentation styling
is in `theme.css`.

Open `index.html` in a browser to preview. Reveal.js 6.0.2 loads from
jsDelivr, so the preview needs an internet connection. Use the arrow keys
or on-screen controls to navigate, and press Esc for the slide overview.

GitHub Pages serves the root of `main`. The site uses static HTML and CSS
with no build step.
