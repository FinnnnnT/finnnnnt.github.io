# Finn Tang | Interactive portfolio

[Studio](https://finnnnnt.github.io/) · [All projects](https://finnnnnt.github.io/#work) · [FT Arcade](https://finnnnnt.github.io/#arcade)

This is the editable source for Finn Tang’s game and industrial design portfolio. GitHub Pages serves the static files in the root of the `main` branch. The React app uses hash routes so a case study can be shared directly.

## Run locally

Use Node 24 and pnpm 11. From this branch run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local address printed by Vite. For a type check and production bundle, run `pnpm build`. Preview the files in `dist` with `pnpm preview`.

## Explore

- Drag to rotate the monitor. Tap its glass or scroll to see previews. The round buttons below the glass switch projects. The rectangular power button turns the screen off and back on. The keyboard arrows, wheel, horizontal swipes and numbered scale also change projects. Choose Back to Studio, press Escape, swipe down outside a draggable model or scroll up from the first project to return.
- On a wide display, each of the six cartridges cues a different project. Turn the lamp or monitor off and on. Select the sketchbook or keyboard for the full catalog, the camera or portrait for the profile, the mug for contact, or the controller for a three-game arcade.
- The persistent navigation also reaches the catalog, profile and contact pages. The catalog supports filters, search, and grid and list views. Press the slash key for search.
- On portrait phones, scroll from the desk into the complete archive. In the showcase, drag across a product to rotate it. On its case study, choose Rotate in 3D to inspect the model separately. Sound starts muted. Once enabled, the music continues across the site. Use the waveform in the header or the studio controls to mute it. The studio supports reduced motion, and the still frame and navigation remain available without WebGL.

## Edit the site

- `src/projects.ts` contains case study copy, category, credits, tools and outgoing links. Use a stable id for every project. The first six entries correspond to the cartridges.
- `src/media.ts` and `src/captions.ts` map project ids to gallery images and captions. Preview loops and posters live under `public/loops`. Edit `clips` in `src/media.ts` for moving previews. Gallery layouts in `src/Pages.tsx` specify how many figures appear per row. Update dimensions in `src/ratios.ts` for new images.
- `src/Pages.tsx` holds the archive, image viewer and contact information. `src/Profile.tsx` contains education, industry experience and favorites. To update `public/resume.pdf`, edit and run `tools/resume.py` after installing its listed Python dependencies.
- `src/World.tsx` handles input, GSAP camera and prop animation, rendering and disposal. `src/Monitor.ts` defines the cabinet, curved display, signal shader and video textures. The desk and props are in `Desk.ts`, `BaseUnit.ts`, `Keyboard.ts`, `LeftDesk.ts` and `RightDesk.ts`.
- `src/Arcade.tsx` hosts Liftwell Ascent, Night Circuit and Blackjack. `src/GameScreen.ts` maps the games to the CRT and translates input from the curved glass back to game coordinates. `src/LockScreen.ts` draws a phosphor-style emblem from the supplied silhouette, custom lettering and the visitor’s clock. Press Escape to return to the game menu, then again to leave the arcade.
- `src/sound.ts` schedules the electric piano score and arcade cues. `src/Foley.ts` loads a single `public/desk.mp3` after sound is enabled. The ten desk effects were generated with OpenAI Sound, then edited and mixed for the physical controls. Each clip entry gives the start time and duration in seconds and its playback gain.
- `src/Products.ts` implements four interactive 3D studies reconstructed from the designer’s photography and boards. Geometry is approximate. `src/Turntable.ts` provides lighting and an offscreen render target for the CRT. The original photographs remain available in the case studies.

- `public/familyboard/index.html` is a standalone bilingual product demo. There is no account or cloud sync. It saves changes in this browser and uses two fixed cities for weather. [Credits](public/familyboard/credits.txt) list bundled photo and font sources. The 36-second film in `public/work/familyboard` uses English motion typography and captures of this build. Three phone previews open their respective tabs.

## Rendering and assets

The time cycle in `src/World.tsx` uses device-local time with gradual changes around dawn and dusk. The scene does not request geolocation. [Homecoming Center Rooftop](https://polyhaven.com/a/homecoming_center_rooftop) provides the daytime skyline. The artwork for Please Act Normal is an original portfolio title card for an in-progress game. The Tiny Escape preview edit, stills and embedded test video come from [the project recording](https://www.youtube.com/watch?v=bOls1XBLLjY).

Three.js generates the studio geometry. A custom shader samples the window area of an AI-generated night scene in `public/window.webp` and adds rain. `public/studio.webp` is a capture of the working WebGL scene. [Surface credits](public/surface/credits.txt) cover the CC0 manufacturing textures, walnut and night environment for reflections. Font licenses are in `public`.

The inline loading screen in `index.html` covers the studio until its first render or fallback. The 3D module and arcade load separately. The renderer limits pixel count, adjusts resolution on slow devices and reuses the static desk between full scene updates. Moving props update shadows up to 30 times per second. The camera reuses the shadow map during its return trip. The CRT reuses one inline video player. `src/Preview.ts` tracks playback and offers a manual start or retry on the screen if playback is blocked or stalls. With reduced motion, previews wait for a tap. Without WebGL, the selected video uses native browser controls.

Implementation references include the [Three.js renderer](https://threejs.org/docs/pages/WebGLRenderer.html), [physically based materials](https://threejs.org/docs/pages/MeshStandardMaterial.html), and Epic’s [real-time rendering guidelines](https://dev.epicgames.com/documentation/unreal-engine/guidelines-for-optimizing-rendering-for-realtime-in-unreal-engine).

The portfolio content comes from [Finn’s original site](https://finntang.github.io/) and [its public repository](https://github.com/FINNTANG/FinnTang.github.io). The Shmupformer gameplay video and the earlier FamilyBoard prototype and demo link out to that site. The reference recordings are not part of this repository.

## Check changes

With Chrome installed and the development server on port 5173, run

```sh
node tests/studio.mjs
node tests/channels.mjs
node tests/preview.mjs
node tests/sound.mjs
node tests/world.mjs
node tests/exhibits.mjs
node tests/console.mjs
```

Set the environment variable `SITE` to target another URL. For `tests/preview.mjs`, set `BROWSER` to `webkit` to run against an installed Playwright WebKit. It checks the actual rendered glass as well as playback progress. Captures go to the ignored `.cache` directory.

## Publish

Commit editable files to `source`. Build the project and publish the contents of `dist`, including `.nojekyll`, to the root of `main`. With Git access to this repository, `pnpm dlx gh-pages -d dist -b main --dotfiles` can publish the build. Check the Pages workflow and the live site after deployment.
