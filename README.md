# Stellar Physics Lab

An interactive, mobile-friendly Physics learning playground. Explore core concepts, experiment with simple models, calculate values and practise with short quizzes.

## Included in this starter release

- Physics topic cards: Mechanics, Electricity, Waves & Sound, Optics and Magnetism
- Motion playground for initial velocity, acceleration and displacement
- Topic 17 DC measurement bench: source, digital ammeter/voltmeter/ohmmeter/power meter, resistivity and temperature model, power and energy calculations
- Topic 18 two-loop Kirchhoff network solver with branch ammeters, parallel voltmeters, mesh-current equations, KCL/KVL residual checks
- Topic 21 AC virtual bench with series ammeter, parallel voltmeter, selectable pure-resistor/pure-capacitor loads, RMS/peak readings, frequency controls and phase waveform
- Topic 27 Planck-law blackbody spectrum, Wien peak and Stefan power model; interactive photoelectric lab with metal work functions, threshold frequency/wavelength, stopping potential and intensity-vs-kinetic-energy behavior
- Four-band resistor colour-code decoder with tolerance
- Ohm's law and speed-distance-time calculators
- Series/parallel resistor-network calculator with equivalent resistance and total-current readouts
- Formula field notes and a short knowledge-check quiz
- Responsive layout, reduced-motion support and lightweight CSS animations

## Run locally

No build step or package installation is required. Open `index.html` in a browser, or serve this folder with any static HTTP server.

## Run tests

Run the dependency-free Node.js regression suite from the repository root:

```bash
node --test tests/*.test.cjs
```

## Project structure

- `index.html` — page structure and learning content
- `styles.css` — responsive design system and animations
- `app.js` — simulations, calculators, resistor decoder and quiz logic

## Accuracy notes

The motion playground uses the constant-acceleration equation `s = ut + 1/2 at^2` over a four-second interval and clamps the visual marker to the 0–40 m track. The Ohm's law model uses `V = IR`. These are educational models, not laboratory instrumentation.

## Roadmap

- Expand theory notes, worked examples and visual experiments from each uploaded course chapter
- Add more interactive experiments for waves, optics and magnetism
- Expand the question bank and add progress tracking
- Add Burmese/English lesson content

## License

No license has been added yet. All rights remain with the repository owner until a license is chosen.


## Course-based virtual laboratory

The course lab is based on the user's Notion `Phy` materials:
- Topic 17, Part 2 — current, resistance, resistivity, temperature variation, electrical energy and power.
- Topic 18, Part 2 — Kirchhoff junction rule and loop rule.
- Topic 21, Part 1 — AC circuit theory.
- Topic 27, Part 1 — blackbody radiation and photoelectric effect.

Topic 18 uses a two-mesh ideal DC network. For clockwise mesh currents:
```
(R1 + R3) I1 - R3 I2 = E1
-R3 I1 + (R2 + R3) I2 = E2
I3 = I1 - I2
```
The UI displays the three branch meter readings and checks the junction and loop residuals. The theory panel explains the sign convention and includes a worked numerical example.

All instrument readings are computed by an ideal mathematical model. They are not measurements from physical hardware. Material resistivity/temperature coefficients are reference approximations. The Topic 27 spectrum curve remains a qualitative schematic, not a numerically sampled Planck spectrum.

The course section uses constrained responsive SVGs and clipped overflow to avoid horizontal page spill on narrow screens.

- Topic 17 Part 2 expanded lab: ideal DC ammeter/voltmeter, fixed resistor and resistivity wire model, temperature coefficient, electrical energy (J/Wh/kWh), configurable electricity tariff/cost, and calorimetry heater with mass, specific heat, temperature rise and efficiency.


## Visual system

The interface uses an original cinematic, dark orbital design system informed by MotionSites.ai's public 3D/interactive and motion-design categories: https://www.motionsites.ai/templates/3d. It does not copy a template's source code or proprietary assets.

- Space Grotesk display typography with DM Mono technical labels.
- Deep graphite surfaces, electric-lime highlights and cyan instrument accents.
- CSS orbital motion, ambient lighting, glass-like data panels and responsive scroll reveals.
- Pointer parallax is limited to fine-pointer devices and disabled when reduced motion is requested.
- Mobile navigation reports its expanded state to assistive technology and closes with Escape.
- Existing simulations, course models, calculators and test behavior are preserved.
