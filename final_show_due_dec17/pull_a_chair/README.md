# Pull a Chair

A miniature room with two red chairs. A camera (iPhone) tracks them with OpenCV.js. How close the chairs are decides which hand-drawn animation plays: A alone, B comes in, waving lines, flower, fireworks, drifting apart, lights down.

Open `index.html` (in Chrome, through a local server, e.g. `python3 -m http.server`).

I actually made slides for this: https://www.figma.com/deck/vRgMmt1bvgJxjxnwpUshXM


## How the files work together

```
iPhone camera
     |
     v
CAMERA SIDE (index.html)
  sketch.js      finds the red chairs, measures closeness
  steady.js      ignores hands and glints
  floor.js       calibrates the floor, chair position in cm
  messenger.js   sends closeness + chairs onward
     |
     |-----------------------------+
     v                             v  (BroadcastChannel)
ANIMATION SIDE (same page)      PROJECTOR WINDOW (projection.html)
  preview.js   3D room view        projection.js   maps walls + floor
       \                               /
        +------- story.js ------------+
                 the 5 scenes
```

## Files

| File | Lines | Job |
|---|---|---|
| `index.html` | | the page you open, loads everything |
| `sketch.js` | 366 | finds the red chairs, measures closeness |
| `steady.js` | 61 | waits for a shape to hold still, so hands don't move the chairs |
| `floor.js` | 120 | floor calibration, chair position in cm |
| `messenger.js` | 38 | sends closeness and chair positions to the animation |
| `story.js` | 594 | all 5 scenes, scene switching, hand-drawn texture |
| `preview.js` | 99 | shows the animation as a 3D room in the page |
| `projection.html`, `projection.js` | 156 | projector window with p5.mapper |
| `maps/map.json` | | saved projector corner calibration |
| `icon.png` | | gallery icon |

## How the scene is chosen

Closeness goes from 0 (far) to 1 (touching). `sceneForChairs()` in `story.js` picks the scene:

| Chairs | Closeness | Scene |
|---|---|---|
| one | | 1. A: blue line, squares |
| two, far | 0 to 0.26 | 2. B: yellow line, circles |
| closer | 0.26 to 0.54 | 3a. waving lines |
| closer | 0.54 to 0.80 | 3b. flower |
| almost touching | 0.80 to 1 | 3c. fireworks |
| far again, after they met | 0 to 0.26 | 4. dissociation |
| B removed, after they met | | 5. lights down |

The code remembers if the chairs have been close before (`met`), so the same distance means "meeting" the first time and "drifting apart" after.

## Keys (on the room view)

- `1` to `5` pick a scene (`3` again cycles wave, flower, fireworks)
- `a` plays all the scenes
- `0` follows the chairs
- `d` mouse demo, `b` brings chair B in or out

## Where to look in the code

- Red detection: `findChairs()` in `sketch.js`
- Closeness: `updateCloseness()` in `sketch.js`
- Calming the boxes: `steadyChairs()` in `steady.js`
- Picking the scene: `sceneForChairs()` in `story.js`
- Morphing between scenes: `picture()` in `story.js`
- Hand-drawn texture: `shaken()` in `story.js`
- Each scene: the `SCENES` object in `story.js`

## Settings worth changing

- `WOBBLE` in `story.js`: how scribbly the lines are
- `INK_A`, `INK_B` in `story.js`: the two colors
- `FAR`, `FLOWER_AT`, `FIREWORKS_AT` in `story.js`: distances where the scenes change
- `SETTLE` in `steady.js`: how long a shape must hold still
