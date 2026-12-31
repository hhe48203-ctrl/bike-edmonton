# Modelling an Edmonton Landmark

This walkthrough explains how hand-made landmarks are structured in Bike Edmonton, using the Universiade Pavilion (Butterdome) as a concrete example.

## How landmarks are wired up

1. **Building file** — Each landmark exports an object with its world coordinates, bounds, optional replaced map building IDs, collision footprint, and procedural geometry builder. For University of Alberta North Campus, buildings live under `src/places/uofa/` and use the `campus()` helper in `src/places/uofa/kit.ts`.
2. **Area `place.ts`** — `src/places/uofa/place.ts` imports each building module (`butterdome`, `quad`, `south`, `engineering`, `grounds`, `pathLamps`, `quadDetails`) and exports a `place` object containing `id`, `name`, `landmarks`, and optional `trees`.
3. **Registration** — Register every area in two places:
   - **Distant scenery:** Import the area `place` in `src/places/all-places.ts` and push it onto `changed` from `src/places/landmarks.ts` (read through `allPlacesOf()` by `src/far/scenery.ts` and `src/far/stand-ins.ts`).
   - **Nearby tiles:** Add an entry to `edmontonPlaces` in `src/places/edmonton.ts` with the module's `file`, an inclusive `[minTx, minTz, maxTx, maxTz]` tile `box` covering the area, and a `fetch` function that dynamically imports its `place.ts`. For example, U of A is registered as:
     ```ts
     { file: './uofa/place.ts', box: [-23, 11, -12, 25], fetch: () => import('./uofa/place.ts') },
     ```
     `src/places/load.ts` reads `edmontonPlaces` via `edmontonFilesOf(tile.tx, tile.tz)` to decide which modules `src/core/stream/tile-worker.ts` loads for each tile.

```text
src/places/all-places.ts (distant scenery)
src/places/edmonton.ts -> src/places/load.ts (nearby tiles)
  -> src/places/uofa/place.ts
       -> src/places/uofa/butterdome.ts (uses campus() from src/places/uofa/kit.ts)
```

## Example: Universiade Pavilion (Butterdome)

In `src/places/uofa/butterdome.ts`, the Butterdome is defined with `campus({...})`:

- **`id` / `name`:** `'uofa-butterdome'` and `'Universiade Pavilion (Butterdome)'`.
- **`at`:** `[x, z]` world anchor (`[-2440, 2352]`). The `campus()` helper translates `out` by `(-at[0], -out.where(0, 0, 0)[1], -at[1])` so geometry inside `build()` can use world `x`/`z` coordinates directly.
- **`base` / `height` / `radius`:** Ground elevation (`70.8`), approximate height (`23`), and culling radius (`80`).
- **`replaces`:** Map building IDs (`[88915]`) hidden so the hand-made model does not overlap the base footprint.
- **`stop`:** Closed collision footprint ring(s) (`[ring]`). `campus()` passes each ring (closing it back to `ring[0]`) to `world.stop(...)`.
- **`build(out, lod)`:** Emits materials and shapes using the builder helpers:
  - Surface presets or objects such as `{ surface: 'paint.gloss', tint: [238, 184, 6], wear: 0.15, gloss: 0.5 }`, `'roof.gravel'`, and `'steel.galvanised'`.
  - Geometry calls such as `wall.sweep(...)`, `wall.face(...)`, `wall.tube(...)`, and `out.prism(...)`.
  - `lod` guards (`if (wall.lod > 0) return;`) to skip fine seams and mullions at lower levels of detail.

Shared helpers in `src/places/uofa/kit.ts` (`outward`, `sides`, `roof`, `house`, `fins`, `band`, `pane`, `pedway`, `creeper`) handle winding order, roofs, windows, and facades.

## Where to put a correction or new model

- **Fix an existing landmark:** Edit its file under the matching area folder in `src/places/<area>/` (for example, `src/places/uofa/butterdome.ts` for the Butterdome). Keep changes scoped to that building.
- **Add a landmark in an existing area:** Add a new `.ts` file under `src/places/<area>/`, export the landmark object, import it in `src/places/<area>/place.ts`, and include it in the `landmarks` array.
- **Add a new area folder:** Create `src/places/<area>/place.ts` exporting `place`, then register it in both paths: import it in `src/places/all-places.ts` and add it to the `changed.push(...)` call (for distant scenery), and add a `{ file, box, fetch }` entry to `edmontonPlaces` in `src/places/edmonton.ts` with an inclusive tile `box` covering the area and a `fetch` function importing its `place.ts` (for nearby tiles via `src/places/load.ts`).

## Check your change locally

1. Install dependencies and start the dev server (Node.js 24 is used in CI):

   ```sh
   npm ci
   npm run dev
   ```

2. Open the local Vite URL printed in the terminal. To jump straight to the Butterdome example area, append `?fly=garneau`, or press `M` to open the map and pick **University of Alberta**. From the `?fly=garneau` landing point, look southwest for the bright yellow building about 560 m away in a straight line.
3. Check silhouettes, roofline height, ground contact, seams, and collision while riding around the building. Include before/after screenshots for visible changes in your pull request.
4. Run the repository checks before opening a pull request:

   ```sh
   npm test
   npm run build:pages
   npm run preview
   ```

## Reference images and attribution

- Do **not** commit reference photographs, third-party models, textures, or large binary assets unless their source and licence are cleared in the issue first.
- In your issue or pull request, link publicly available reference material (for example, Mapillary, KartaView, or Wikimedia Commons) and note its licence (such as CC BY-SA).
- Stick to public streets and landmarks. Do not include private addresses or personal locations.
