# G1620: Compass Pantograph

G1620 is a single-screen 2D game made with HTML5 Canvas and vanilla JavaScript.
Operate a brass pantograph, trace blueprints onto giant walls, and keep central
pressure below its redline.

## Levels

- **Level 1 - Guided Passage:** Learn to turn, adjust scale, and trace on a
  calm chart.
- **Level 2 - Storm Route:** Chart three linked nodes while shifting storms
  periodically block the tracing route.
- **Level 3 - Multi-Rig Passage:** Switch between three independent
  pantographs and chart each wall.
- **Level 4 - Scarce Supply:** Chart three stormy nodes with faster storms and
  a limited six-second vent reserve.
- **Level 5 - Final Storm Passage:** Combine three switchable pantographs,
  faster storms, and limited venting; finish the atlas after charting every rig.

Levels require at least 40% coverage on each wall or node. Pressure rises while
turning, changing scale, and tracing. The run ends at the 90% redline. Levels 4
and 5 share a six-second vent reserve.

## Run the game

- Double-click [`G1620/index.html`](G1620/index.html) to open the game in a
  browser directly; no web server is required.
- Or open this repository in VS Code, open `G1620/index.html`, and choose **Go
  Live**.

No build step, npm packages, or framework are required. The entry point loads a
classic-script bundle so it also works from the `file://` protocol.

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Start Level 1 | Enter or Space from level select | Click its card |
| Start Level 2 | L from level select | Click its card |
| Start Levels 3-5 | 3, 4, or 5 from level select | Click the level card |
| Turn the needle | A/D or Left/Right | Left-drag to aim and trace |
| Change scale | W/S or Up/Down | - |
| Trace a blueprint | Hold Space while turning | Hold and drag the left button |
| Clear the current trace | - | Right-click |
| Vent pressure | Hold V | - |
| Pause or resume | P or Escape | Use the pause dialog |
| Restart the run | R | Use the pause or result dialog |
| Return to level select | M from pause or result screens | Use the dialog button |
| Select a Level 2 or 4 node | 1-3, or Tab for the next incomplete node | Click near its rig pivot |
| Select a Level 3 or 5 pantograph | 1-3, or Tab for the next incomplete rig | Click near its pivot |
| Continue after the Level 5 win | Enter or Space | Click Complete Atlas |
| Toggle sound | B | - |

## Score

- **Run score** = 10 points per percentage point of total wall coverage, plus
  250 points for each completed wall or node.
- **Final score** = run score, plus 2 points for each percentage point of
  pressure remaining at the end of the run.

## Saves and audio

Best scores, completed levels, and the sound setting are stored in browser
local storage. If storage is unavailable or invalid, the game reports it in the
level-select screen and remains playable. Audio uses the Web Audio API and
starts after a user gesture; press **B** to mute or restore it.

## Project layout

- `G1620/index.html` - Canvas entry point
- `G1620/styles/main.css` - Responsive page and canvas styles
- `G1620/src/classic-bundle.js` - Browser bundle loaded by the entry point
- `G1620/src/` - Game source modules for state, controls, tracing, pantograph,
  levels, pressure, storms, audio, saves, and rendering

All game visuals are drawn at runtime; no external game assets are required.
