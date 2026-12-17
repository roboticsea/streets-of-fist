# Streets of Fist

An original neon-noir, side-scrolling arcade beat ’em up inspired by classics such as *Streets of Rage 2*. Built with Phaser 3 and TypeScript, it runs in desktop and mobile browsers without downloaded art or audio assets.

## Features

- Three full districts with twelve escalating enemy encounters
- Streets twice as long as the original stage, with encounters distributed throughout
- A final boss battle against **DJ Volt**
- Responsive movement, directional melee combat, health, scoring, victory, and defeat states
- Keyboard, standard gamepad, and touch controls
- Desktop and touch pause controls, including frozen combat, animation, and music
- Procedurally drawn pixel-art fighters and a layered neon city backdrop
- Original synthesized **128 BPM retro-techno soundtrack**
- Fixed-step gameplay that remains consistent at lower frame rates
- Responsive landscape layout for desktop and mobile screens

## Requirements

- Node.js 20.19+ or 22.12+
- A modern browser with Canvas and Web Audio support

## Getting started

Install dependencies:

```sh
npm install
```

Start the development server:

```sh
npm run dev
```

Open the local URL printed by Vite, normally **http://localhost:5173**.

Press an attack key, gamepad button, or tap the screen to start. Browser autoplay policies require this initial interaction before the soundtrack can play.

## Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD or arrow keys | D-pad or left stick | Left joystick |
| Attack / start | J, Z, or Space | A or X | HIT button |
| Pause / resume | P or Escape | — | PAUSE button or tap while paused |
| Play again | Any attack key | A or X | HIT button |

Attacks land in the direction your fighter faces. Move close to an enemy and align vertically before attacking.

## Objective

Fight through **Neon Alley**, **Midtown**, and **Volt District**. Each district contains four encounters spread across a 5,120 px street. Entering a new district restores your health while preserving your score. Beat DJ Volt in the final encounter to clear the game.

Enemy types have different health, movement speed, reach, and damage. Your score increases for each enemy defeated. If your health reaches zero, use an attack control to restart the game.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run deterministic combat and stage-progression tests |
| `npm run build` | Type-check the project and create a production build |

The production site is generated in `dist/` and can be hosted by any static web server.

## Project structure

```text
src/
  art.ts         Procedural pixel-art fighter textures
  audio.ts       Original Web Audio techno sequencer and combat sounds
  effects.ts     Pooled impact sparks and expanding hit rings
  gameLogic.ts   Deterministic combat, enemy AI, levels, waves, and scoring
  main.ts        Phaser and responsive scaling configuration
  scene.ts       Rendering, HUD, controls, camera, pause, and presentation
  street.ts      Layered parallax scenery, storefronts, neon, and steam
tests/
  gameLogic.test.ts
index.html       Browser entry point and full-screen layout
```

## Verification

Run the automated checks:

```sh
npm test
npm run build
```

The tests cover initial wave creation, directional attacks, one hit per attack, doubled world boundaries, wave and level progression, scoring, boss victory, and player defeat.

For a manual smoke test, complete the game from the title screen through **STAGE CLEAR**, then confirm:

1. All three districts, twelve encounters, and DJ Volt appear.
2. Movement and attacks work with your selected control scheme.
3. Pausing freezes gameplay, animation, and music; resuming continues cleanly.
4. The soundtrack starts after interaction and continues looping.
5. Defeating the boss displays the stage-clear screen.
6. Attack controls restart the game after victory or defeat.

## Assets and technology

All fighter graphics, scenery, music, and sound effects are generated locally by the game. No *Streets of Rage* characters, artwork, music, or other proprietary assets are included.

Built with [Phaser 3](https://phaser.io/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), and [Vitest](https://vitest.dev/).
