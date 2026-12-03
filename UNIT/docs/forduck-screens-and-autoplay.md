# Forduck screens and autoplay — 2026-12-03

## Git and screen provenance

- Verified UNIT's remote main (`cherry-spread/UNIT`) and tracked `B.forduck/` files. The latest commit touching that folder was `63fb4d0` when checked.
- `B.forduck/README.md` identifies https://forduckapp.vercel.app/ as the original public app. The tracked folder is a preserved deployment plus data/recovery tools, not the original React source repository.
- No separate Forduck source repository was found among the current Git credential's accessible repositories. Do not imply that editable original source was recovered.
- Captured actual public app screens: introduction, language selection, and neighbor-community introduction. No login, agreement acceptance, location request, or private user data was needed.
- The JPEG files in `public/assets/forduck-{intro,language,neighbors}.jpg` are browser captures of the public app at 390×844. They replace the previous CSS mock screens in home, Work and project detail. The project copy now describes a Korean-life service for foreign residents, rather than the earlier generic learning example.

## Autoplay diagnosis and reference behavior

- Reproduced the published UNIT failure: the previous arrow button retained focus, playback was not explicitly paused, but `showcase:focus-within` stopped the timer permanently while that button kept focus.
- The live reference runtime `/_nuxt/CHpZF8Bs.js` sets its carousel interval to 7 seconds. Entry uses a 1.2-second directional clip reveal plus 300px image translation; exit moves the old image 200px over 1.5 seconds.
- Updated UNIT to 7 seconds and the matching directional clip/translation. Focus on arrow/pause controls no longer stops autoplay. Focus on a project link still suspends automatic changes, preserving keyboard access.
- Added a visible interval progress line. Explicit pause, background-tab visibility, open navigation and open inquiry dialogs still suspend playback and resume through their respective state changes.
- Reduced motion defaults to paused and disables movement. Explicitly pressing play can still cycle static slides.

## Verification

In the live browser preview, clicked Next and left it focused: count advanced from 02 to 01 automatically at the next 7-second interval, with playback still running. Confirmed the following cycle, explicit pause, real screenshot asset loading, and the link into the actual Forduck detail route. Public deployment checks follow the final commit.
