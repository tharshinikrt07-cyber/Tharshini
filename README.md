# G1620: Compass Pantograph

G1620 is a single-screen, 2D resource-management game made with HTML5 Canvas
and vanilla JavaScript. Operate a brass pantograph, trace chart blueprints onto
giant walls, and keep the fictional pressure gauge below its redline.

## Run the game

1. Open this repository in VS Code.
2. Open `G1620/index.html` with the Live Server extension.
3. Use the level cards or keyboard to begin. No build step or npm packages are
   required.

Serving the files over HTTP is recommended for browser module and local-save
support.

## Objective and levels

- **Level 1 - Guided Passage:** Follow the three-step tutorial on a calm chart
  and trace at least 40% of the wall.
- **Level 2 - Storm Route:** Trace at least 40% on each of three linked nodes.
  Shifting storms can block the needle-to-wall route; turn and reposition to
  find a clear path.
- **Level 3 - Multi-Rig Passage:** Trace at least 40% on each of three
  independent pantographs. Switch rigs while preserving each rig's trace.
- **Level 4 - Scarce Supply:** Chart three nodes through storms that move twice
  as fast as Level 2. Venting is limited to a six-second reserve for the run.
- **Level 5 - Final Storm Passage:** Switch between three independent
  pantographs while storms move twice as fast and venting remains limited to
  six seconds. Chart all three rigs, then continue to the game-complete screen.
- Manage central pressure while turning, changing scale, and tracing. Hold
  **V** to vent; Levels 4 and 5 have only six seconds of venting available.
  The redline is 90%.
- Final score combines coverage, completed walls/nodes, and remaining pressure
  reserve.

## Controls

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Start Level 1 | Enter or Space from the level select | Click the Level 1 card |
| Start Level 2 | L from the level select | Click the Level 2 card |
| Start Level 3 | 3 from the level select | Click the Level 3 card |
| Start Level 4 | 4 from the level select | Click the Level 4 card |
| Start Level 5 | 5 from the level select | Click the Level 5 card |
| Turn the needle | A/D or Left/Right | Left-drag to aim and trace |
| Change scale | W/S or Up/Down | - |
| Trace a blueprint | Hold Space while turning | Hold and drag the left button |
| Clear the current trace | - | Right-click |
| Vent pressure | Hold V | - |
| Pause or resume | P or Escape | Use the pause dialog |
| Restart the current run | R | Use the result or pause dialog |
| Return to level select | M from pause or result screens | Use the dialog button |
| Continue after the Level 5 win | Enter or Space | Click Complete Atlas |
| Toggle sound | B | - |
| Select a Level 2 node | 1-3, or Tab for the next incomplete node | Click near a node's rig pivot |
| Select a Level 3 pantograph | 1-3, or Tab for the next incomplete rig | Click near a pantograph's pivot |
| Select a Level 4 node | 1-3, or Tab for the next incomplete node | Click near a node's rig pivot |
| Select a Level 5 pantograph | 1-3, or Tab for the next incomplete rig | Click near a pantograph's pivot |

## Saves and audio

Best scores, completed levels, and the sound setting are stored in the browser's
local storage for the current browser profile. If storage is unavailable or
invalid, the game reports that in the level-select screen and remains playable.

Audio is generated with the Web Audio API and starts after a user gesture.
Press **B** to mute or restore it. The game remains playable without audio
support.

## Project layout

- `G1620/index.html` - Canvas entry point
- `G1620/styles/main.css` - Responsive page and canvas styles
- `G1620/src/` - Game state, controls, tracing, pantograph, levels, pressure,
  storms, audio, saves, and rendering

All game visuals are drawn at runtime; no frameworks or external game assets
are required.
