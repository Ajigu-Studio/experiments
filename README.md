# ajigu experiments

Small interactive projects you can try in a browser. Each project lives at its own URL and uses relative asset paths.

## [Rainy Night in Fuzhou](https://experiments.ajigu.com/fuzhou-rain/)

Tap a lantern to switch it on or off. Try changing the rain, shining the flashlight across the alley or inspecting the light layers. Sound starts only when you turn it on.

Four independent lighting passes, a relative depth map and a normal map were created from the same Gemini image. The renderer uses Three.js r181 and runs in the browser. The light separation method was inspired by [KANA’s experiment](https://x.com/KanaWorks_AI/status/2130907191117062567). The Three.js MIT license is included in the renderer.

The [ajigu website](https://ajigu.com/) hosts the experiment gallery.

### [How the interactive scene works](https://experiments.ajigu.com/fuzhou-rain/how-it-works/)

The illustrated article uses the scene's `weather.js` for raindrops, eaves,
road boundaries and ripples. The diagram uses high-contrast colors over the
still photo. The lighting demo reuses the scene renderer without rain or water distortion.
The second figure compares the original frame with Gemini’s left-far-lantern
edit and the encoded light removal map.
