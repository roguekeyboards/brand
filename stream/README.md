# Rogue Keyboards stream setup

Everything for the Twitch stream: the OBS pages, the OBS script, the StreamElements widgets, and notes on the cameras, lights and OBS settings, so the setup can be rebuilt after a reset. None of it is published with the npm package.

- [`streamelements/`](streamelements/README.md): the branded chat and alert widgets.
- [`obs/noise-suppression-toggle.lua`](obs/noise-suppression-toggle.lua): an OBS script that adds a hotkey to turn the mic's noise suppression on and off, for keyboard sound tests. Install steps are at the top of the file.
- [`pages/`](pages/): the OBS pages: Browser Sources and a dock. `mise run gen` fills in their fonts, colours and wordmark and writes them to [`dist/`](dist/), so each works as a lone file. Point OBS at `stream/dist/`, never `stream/pages/`.

  | Page             | Use                                                                                                                                                                     |
  | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `holding.html`   | Animated starting soon and be right back screens. `?screen=brb` picks be right back; see the comment at the top                                                         |
  | `soundtest.html` | The intro in front of a keyboard sound test: the wordmark, then the build's parts from `soundtest/build.json`. Can switch OBS to the sound test scene itself; see below |
  | `nr-dock.html`   | A Custom Browser Dock showing whether the mic's noise suppression is on, and whether the mic is muted. Click it to toggle noise suppression; see below                  |

- [`soundtest/`](soundtest/): `build.example.json`, the template for the sound test intro's `build.json`.
- The stream logo (`stream-logo*.svg` and `.png`) is brand artwork, so it's in the package's [`dist/`](../dist/).

## Gear

| What             | Model                                                      | Notes                                                                                       |
| ---------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Keyboard camera  | Sony a6700 with a Sigma 18-50mm f/2.8 DC DN                | Used for the Over Shoulder shot. Streams over USB through a 5m fiber USB-C cable.           |
| Camera power     | SmallRig NP-FZ100 dummy battery                            | Plugged into the power strip at the tripod's base.                                          |
| Memory card      | Lexar 1800x Gold 128GB V60                                 | Checked with `f3` as genuine.                                                               |
| Tripod           | Vanguard Alta Pro 2+ 263AB G2 with BH-60 head              |                                                                                             |
| Face camera      | Logitech Brio ("Face Brio")                                |                                                                                             |
| Overhead camera  | Logitech Brio ("Keyboard Brio")                            |                                                                                             |
| Lights           | 2× Elgato Key Light Air MK.2, on SmallRig 12.9" magic arms | Face light: off to one side, not centered above the monitor. Keyboard light: on the tripod. |
| Extra desk light | BenQ ScreenBar Halo                                        |                                                                                             |

## Settings that matter

**Color:** everything is at 5000K: both Key Lights, the Halo, both Brios and the a6700. The a6700 uses Creative Look ST.

**Face Brio** (set in OpenLogi, Streaming preset):

- Auto exposure, auto white balance and backlight compensation off.
- Contrast, saturation and sharpness at 128. Exposure about 850.

**Keyboard Brio** (set in OpenLogi, Streaming preset):

- 1920×1080 in OBS (Properties → Preset), plugged into a USB port on the Mac itself. Not 4K; see Lessons learned.
- Manual focus, exposure 250, saturation lowered a little to match the a6700.

**OBS scenes:** Keyboard-Face, Face Center Large, Keyboard Overhead, Over Shoulder, Starting Soon, BRB, Sound Test Intro.

- **Sound Test Intro** is one browser source: `stream/dist/soundtest.html` with "Local file" ticked, "Refresh browser when scene becomes active" ticked, and Page permissions at "Advanced access to OBS". What it shows comes from `soundtest/build.json`, which isn't committed: copy [`soundtest/build.example.json`](soundtest/build.example.json) to it once, then edit it before each recording. Empty or missing fields are left out. It plays its two 5-second cards and switches to `next_scene` by itself, so pick Sound Test Intro, start recording, and the intro is already in front of the sound test, with no splicing.

- Every camera scene has a Paste (Reference) copy of the a6700 source, so OBS never lets go of the camera and it doesn't power down.
- The StreamElements overlay is one browser source, "Overlay", in every camera scene.

**Mic:** one source, "Mic" (the AT3250 through the Scarlett Solo), set to Mono with audio monitoring off. It has a Noise Suppression filter (RNNoise), which a macropad key turns off for sound tests through the script above.

**Noise suppression dock:** `stream/dist/nr-dock.html`, docked beside Scene Transitions, Stats and Controls. It shows **NR ON** on navy, **NR OFF** on amber, and a dashed outline when it can't reach OBS, so a broken link never looks like off. It talks to OBS's WebSocket server, and clicking it presses the script's hotkey, so the script still does the toggling. To set it up:

1. OBS → Tools → WebSocket Server Settings: tick **Enable WebSocket server**. Note the port (4455) and click **Show Connect Info** for the password.
2. OBS → Docks → Custom Browser Docks: name it "Noise suppression" and give it the URL `file:///Users/jay/Development/roguekeyboards/brand/stream/dist/nr-dock.html?password=…`, with the password URL-encoded. The URL stays in OBS's own settings on this Mac. The other options (port, source, filter, hotkey) are at the top of the page.
3. Drag the dock into place.

The noise suppression script must be loaded for clicking to work. Without it the dock still shows the state, and says "hotkey not found" when clicked.

**Mac:** "Prevent automatic sleeping on power adapter when the display is off" is on.

## Lessons learned

- **Forehead shine:** a light centered above the camera reflects straight into the lens. Move it 30–45° to one side.
- **Purple background:** the purple wall behind the monitors bounces purple light onto the grey walls. Keep the lights from washing that wall.
- **Don't run a Brio at 4K:** macOS decodes the Brio's 4K feed on one CPU core, in its `VTDecoderXPCService` process, and it can't keep up. First the picture lags a few seconds, then everything drops to 1–2 fps. Restarting OBS doesn't fix it; unplugging the Brio does. Keep it at 1080p, and frame the shot with the camera, not an OBS crop, so it stays sharp.
- **Don't monitor the mic through OBS:** OBS's monitoring device is the Scarlett, which the mic also comes in on. With Mic set to "Monitor and Output", OBS's audio stalls on the Scarlett and blocks video rendering, dropping everything to 1–2 fps with "Frames missed due to rendering lag" climbing. Keep Mic and Mic Raw on Monitor Off and use the Scarlett's Direct Monitor to hear yourself.
- **Brio settings drifting:** turn off every Auto setting, or the camera keeps undoing your changes.
- **Docker filled the disk:** Docker's virtual disk can grow to 1 TB. Keep its limit lower in Docker Desktop → Settings → Resources, and prune old images now and then.
