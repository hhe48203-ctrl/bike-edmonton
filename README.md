# Ride a bike through Edmonton

**[Play in your browser](https://bike-edmonton.pages.dev/)** · [Report a bug](https://github.com/hhe48203-ctrl/bike-edmonton/issues/new?template=bug_report.md) · [Suggest a landmark](https://github.com/hhe48203-ctrl/bike-edmonton/issues/new?template=landmark.md)

Fly over Edmonton, land on a bike and ride anywhere in the city, right in the browser. Streets, buildings, terrain, the river valley, trees and transit follow open survey data. Campus, downtown, Whyte Avenue, the Legislature and West Edmonton Mall are modelled by hand. No download or account needed.

Start at [Whyte Avenue](https://bike-edmonton.pages.dev/?fly=whyte), [University of Alberta](https://bike-edmonton.pages.dev/?fly=garneau), [Walterdale Bridge](https://bike-edmonton.pages.dev/?fly=rossdale), or [Churchill Square](https://bike-edmonton.pages.dev/?fly=churchill).

| Whyte Avenue | University of Alberta |
|---|---|
| ![Riding along Whyte Avenue](media/ride-whyte.gif) | ![Riding up to the Butterdome](media/ride-butterdome.gif) |

| | |
|---|---|
| ![Downtown from the river valley](media/downtown.jpg)<br>Downtown from the river valley | ![Walterdale Bridge](media/walterdale-bridge.jpg)<br>Walterdale Bridge |
| ![Alberta Legislature](media/legislature.jpg)<br>Alberta Legislature | ![Muttart Conservatory](media/muttart.jpg)<br>Muttart Conservatory |
| ![Art Gallery of Alberta](media/art-gallery.jpg)<br>Art Gallery of Alberta | ![Rogers Place](media/rogers-place.jpg)<br>Rogers Place |
| ![Princess Theatre, Whyte Avenue](media/princess-theatre.jpg)<br>Princess Theatre, Whyte Avenue | ![Arts Building, University of Alberta](media/arts-building.jpg)<br>Arts Building, University of Alberta |

## What is in it

- **University of Alberta:** North Campus building by building, from the Arts Building, the Quad and HUB Mall to CCIS and the Butterdome, plus South Campus.
- **Downtown:** Jasper Avenue, Churchill Square, the Art Gallery of Alberta, Rogers Place and the towers around them.
- **Old Strathcona:** Whyte Avenue with the Princess Theatre and the old post office.
- **River valley:** real terrain, the North Saskatchewan River and its bridges, trails and autumn trees.
- **Further out:** the Legislature, Muttart Conservatory, West Edmonton Mall, LRT stations, and ETS buses and trains.
- **Everything between:** 399 neighbourhoods; the menu counts the ones you have ridden through.

## First landing

After the animated river valley fades, the map waits for you. Click or tap a street or a place label to fly there. To choose from all 15 starting places, use the list and select **Land here**. You can also press Enter from the map to use the selected place. **Copy link to this place** copies a link that starts at the selected place. Press M during a ride to reopen the map.

Links such as `?fly=whyte` still fly straight to a landmark. Resuming a saved ride skips the picker.

## Controls

| Key | |
|---|---|
| `W` `A` `S` `D` | Pedal, steer, brake |
| `Shift` | Stand on the pedals |
| `Space` | Hop |
| `V` / drag | Change view / look round |
| `M` | City map, with 15 places to start from |
| `P` | Photo |
| `Esc` | Menu: time of day, picture quality, all other keys |

Touch screens and gamepads work too. Holding `W` without steering follows the road by itself.

If it runs slowly, choose a lower picture quality in Menu → Settings. On phones and tablets, choose **Smooth** under Picture; **Save battery** draws half as many pictures a second and keeps the phone cooler. Both take effect at once. A current browser with hardware graphics acceleration and WebGPU or WebGL2 is required; Chrome with WebGPU looks best. If the city does not open, check that graphics acceleration is enabled or try another current browser.

## Help recreate Edmonton

Know a street that looks wrong, a missing campus building or a favourite place in the city? A screenshot and the name of the nearest public street or landmark are enough to get started. You do not need to write code.

- [Report a bug](https://github.com/hhe48203-ctrl/bike-edmonton/issues/new?template=bug_report.md) or [suggest a landmark](https://github.com/hhe48203-ctrl/bike-edmonton/issues/new?template=landmark.md).
- Browse [good first issues](https://github.com/hhe48203-ctrl/bike-edmonton/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22), read the [contribution guide](CONTRIBUTING.md), or follow the [landmark modelling guide](docs/landmarks.md) before sending a pull request.
- If you enjoyed the ride, a GitHub star helps other people find it.

## Run locally

Use [Node.js](https://nodejs.org) 24 (the version used in CI) or a compatible recent Node.js release. From a clone of this repository:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Before sending a pull request, run:

```sh
npm test
npm run build:pages
npm run preview
```

Open the preview URL and try a ride. The build writes the finished game to `dist/` and checks the packaged asset hashes and Cloudflare Pages limits. The static server must not send the game's `.gz` files with `Content-Encoding: gzip`; the Vite development and preview servers are configured for this. No production credentials are needed for local development or pull requests.

## Code

| Folder | |
|---|---|
| `src/places` | Hand-made buildings, one folder per area |
| `src/world`, `src/map` | City data, streets and the map screen |
| `src/ride`, `src/bike` | Riding, steering help and the bike |
| `src/green`, `src/street`, `src/signs` | Trees, street furniture and signs |
| `src/sky`, `src/light`, `src/post` | Sky, light and picture effects |
| `public/files` | Map data, models, textures and sounds |

It is plain TypeScript with [three.js](https://threejs.org), built with [Vite](https://vite.dev).

## Credits

The engine, bike, people, cars, sounds and most textures come from [Ride a bike through New York](https://bikenyc.netlify.app/) by Anmol Tukrel. This Edmonton adaptation uses the original creator’s permission. The city was replaced with Edmonton: map, landmarks, bridges, LRT, buses and trees.

Map data: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, City of Edmonton Open Data, Natural Resources Canada (HRDEM) and Copernicus Sentinel-2. Landmarks were modelled after photographs on Mapillary, KartaView and Wikimedia Commons (mostly CC BY-SA); none of the photographs is included. The full list is in the game under Menu → Credits. Code, map data and third-party assets have different rights and terms; do not assume a single licence applies to everything in the repository.

## Cloudflare Pages (maintainers)

The production site is [bike-edmonton.pages.dev](https://bike-edmonton.pages.dev/). [GitHub Actions](https://github.com/hhe48203-ctrl/bike-edmonton/actions/workflows/deploy.yml) tests, builds and publishes pushes to `main` through Pages Direct Upload. You can also select **Run workflow** on `main` to redeploy. The workflow uses the repository secret `CLOUDFLARE_API_TOKEN`, scoped to Cloudflare Pages Edit on the project account. If the token expires, replace the secret and rerun the job.

Use Node.js 24 for the release checks. After installing dependencies with `npm ci`, run the following commands from the repository root.

```sh
npm test
npm run build:pages
npx wrangler@4 pages dev dist
```

Check the Edmonton map and the credits, then stop the local server. For a manual release, sign in to the Cloudflare account that owns the project and upload the checked build.

```sh
npx wrangler@4 pages deploy dist --project-name bike-edmonton --branch main
```

When changing game assets, update the hashed file names under `public/files` and the entries in `src/core/file-manifest.js` together. The build checks the sizes and hashes of the packaged assets. Browsers can cache paths under `/code/` and `/files/` for one year.
