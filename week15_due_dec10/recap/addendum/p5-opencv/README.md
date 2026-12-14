# p5-opencv: webcam color tracking

Loads [OpenCV.js](https://docs.opencv.org/4.12.0/d5/d10/tutorial_js_root.html) (4.12) directly with a `<script>` tag and uses it with a p5.js webcam sketch. There's no wrapper library: the sketch uses the four OpenCV functions below and a few small helpers.

| Step | OpenCV function | What it does here |
|---|---|---|
| 1 | `cv.cvtColor` | RGBA → RGB → HSV, so color (hue) is separate from brightness |
| 2 | `cv.inRange` | Makes a black-and-white mask of the pixels close to the target hue |
| 3 | `cv.findContours` | Finds the outline of each white blob in the mask |
| 4 | `cv.moments` | Gives each blob's area (`m00`) and center (`m10/m00`, `m01/m00`) |

**Using it:** click an object in the left video to track its color. The mask is on the right. Use ↑/↓ to widen or narrow the hue tolerance. The biggest blob is outlined in yellow.

## Helpers (bottom of `sketch.js`)

- `waitForOpenCV()`: use `await waitForOpenCV()` in `async setup()`. You can't write `await cv`: the OpenCV.js build makes `cv` an object with its own `.then()`, and `await` never finishes on it.
- `p5ImageToMat(img)`: p5 image, video or graphics → new RGBA `cv.Mat`
- `matToP5Image(mat, img?)`: gray, RGB or RGBA `cv.Mat` → `p5.Image`
- `contourToPoints(contour)`: contour → `[{x, y}, …]` for `vertex()`

## Things to know

- **Free your Mats.** Every `cv.Mat` / `cv.MatVector` must be freed with `.delete()`. JavaScript's garbage collector won't do it for you.
- **OpenCV's HSV ranges** are H 0–179, S 0–255, V 0–255. They are not 0–360 / 0–100.
- **Red wraps around** hue 0/179. This sketch clamps the range instead of wrapping, so red is harder to track. Blue, green and orange track best.
- **Run it from a local server** (Live Server, `python -m http.server`, etc.) because webcam access needs `localhost` or `https`.
- **Where OpenCV.js comes from:** the official opencv.org build, served from jsDelivr through the [`@techstark/opencv-js`](https://www.npmjs.com/package/@techstark/opencv-js) npm package. It's about 10 MB but downloads as about 2.5 MB compressed, and the CDN tells browsers to keep it cached. `https://docs.opencv.org/4.12.0/opencv.js` works too, but it downloads as about 3.4 MB and isn't cached by the CDN. To work offline, download either file into this folder and change the `<script src>` in `index.html`.
