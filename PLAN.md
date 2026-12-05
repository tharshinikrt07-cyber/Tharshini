# G1620: Compass Pantograph — Development Plan

## Phase 01 — Repository Inspection and Planning

- Confirm the active branch, worktree status, repository contents, and remote.
- Preserve existing work and make no game-code changes.
- Record the project scope and controlled phase sequence in this plan.

## Project scope

Build a single-screen 2D resource-management game in HTML5 Canvas and vanilla
JavaScript. Players use an azimuth-needle pantograph to trace miniature
blueprints onto giant walls while managing a fictional pressure gauge and,
across five levels, multiple pantographs, scarce resources, and shifting
declination storms. The game has keyboard and mouse controls, clear completion
and failure states, and instant restart, with an antique cartographer visual
style.

## Controlled implementation sequence

1. Repository inspection and planning
2. Project structure and configuration
3. HTML5 Canvas foundation
4. Game state management
5. Main game loop
6. Sea-chart environment
7. Input system
8. Pantograph rig core
9. Scale-driven linkage mechanics
10. Blueprint tracing system
11. Giant wall rendering and trace accuracy
12. Pressure gauge and resource system
13. Redline and failure conditions
14. Declination storms
15. Level 1 implementation
16. Level 2 implementation
17. Game UI and progression
18. Audio, animations and save system
19. Testing and optimization
20. Final polish and release
21. Plan Levels 3-5 and extend the level loader to five IDs
22. Add Level 3 multi-pantograph switching mechanics
23. Build Level 3 layout, outcomes, restart, and HUD
24. Add Level 4 scarce resources and faster declination storms
25. Build and balance Level 4
26. Combine multi-pantograph, scarcity, and storms for Level 5
27. Build Level 5 and the game-complete screen
28. Polish sounds, animations, menu, and level select
29. Fix bugs and balance difficulty across all five levels
30. Finalize README, run instructions, and zip packaging

## Five-level implementation plan

- **Phase 21:** Preserve Levels 1-2; add a five-ID loader boundary, explicitly
  reject Levels 3-5 until implemented, extend saved-score/completion validation
  to five levels while accepting existing two-level saves, and record the
  remaining level work below. Do not expose unfinished levels in the menu.
- **Phase 22:** Add three independent Level 3 pantographs, with 1-3 for direct
  selection and Tab for cycling. Keep the unfinished level out of the menu.
- **Phase 23:** Add Level 3's chart layout, HUD, win/lose handling, and instant
  restart.
- **Phase 24:** Add a finite six-second vent reserve and double-speed
  declination storms for Level 4 only.
- **Phase 25:** Add Level 4's layout and outcomes, restart behavior, and balance.
- **Phase 26:** Combine multi-pantograph switching, scarce resources, and
  storms for Level 5.
- **Phase 27:** Complete Level 5 and add a distinct game-complete screen.
- **Phase 28:** Polish sound and animation, and add the finished menu and level
  select.
- **Phase 29:** Fix bugs and balance difficulty across all five levels.
- **Phase 30:** Clean the README, document run instructions, and package a zip.

## Working rules

- Implement and complete exactly one phase per approval; do not begin the next
  phase automatically.
- Inspect changes, run relevant validation, verify the branch and worktree,
  and commit only that phase's project files after each phase.
- Preserve existing work; never force-push, discard changes, or commit secrets.
- Ask before pushing. If approved, push with `git push origin main`.

## Phase 01 inspection

- Active branch: `main`.
- Worktree: clean at inspection time.
- Tracked project files: none; the repository has no commits yet.
- Remote: `origin` points to
  `https://github.com/tharshinikrt07-cyber/Tharshini.git`.
- No `G1620` project files are present in this workspace.
- Phase 01 is documentation-only; there is no game to run or code test to run.
