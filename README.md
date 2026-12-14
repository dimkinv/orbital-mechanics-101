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

The globe uses public-domain [Natural Earth land outlines](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/),
stored as a canvas path in `vendor/earth-land.js` for local previews.

Add slides as
`<section>` elements inside `.slides` in `index.html`. Presentation styling
is in `theme.css`.

Open `index.html` in a browser to preview. Reveal.js 6.0.2 loads from
jsDelivr, so the preview needs an internet connection. Use the arrow keys
or on-screen controls to navigate, and press Esc for the slide overview.

GitHub Pages serves the root of `main`. The site uses static HTML and CSS
with no build step.
