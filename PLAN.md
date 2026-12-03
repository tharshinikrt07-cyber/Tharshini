# G1620: Compass Pantograph — Development Plan

## Phase 01 — Repository Inspection and Planning

- Confirm the active branch, worktree status, repository contents, and remote.
- Preserve existing work and make no game-code changes.
- Record the project scope and controlled phase sequence in this plan.

## Project scope

Build a single-screen 2D resource-management game in HTML5 Canvas and vanilla
JavaScript. Players use an azimuth-needle pantograph to trace miniature
blueprints onto giant walls while managing a fictional pressure gauge and,
in the advanced level, shifting declination storms. The game will have two
playable levels, keyboard and mouse controls, clear completion and failure
states, and instant restart, with an antique cartographer visual style.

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
