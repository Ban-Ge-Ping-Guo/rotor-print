# Rotor Print

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Switch the mask to counterclockwise rotation and inspect the phase order. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

Turn a photo into a four-phase radial animation. The transparent mask also carries a two-track quadrature pattern, making this a printable optical encoder demonstration for an exhibit, art card or classroom.

![rotor-print in the browser](docs/preview.jpg)

## Use

Open `index.html` locally. The hand-drawn rain loop is ready to turn. Load **one photo** to add rain, or **four frames** for a custom sequence. Files are sorted by natural filename order, center-cropped to a square and flattened against navy. Limits per PNG, JPEG or WebP are 16 MiB and 20 megapixels. Use static images. Processing stays in the browser.

Drag the wheel or scrub its rotation. With 30 cycles, one step is 3° and four steps return to the same frame. Preview only the component you need with the top tabs. Offset simulates a lateral shift in the preview, never in the exports.

1. Choose diameter, cycles, opening fraction and nominal printer resolution. Save both A4 SVGs without changing the settings. The base contains the complete raster images, including portions hidden by clipping, so share only content intended for the recipient.
2. Use an SVG-capable print tool, actual size 100%, white paper for the base and compatible clear film for the mask. Unprinted sections of the mask must stay transparent. Check **both 50 mm bars** with a ruler.
3. Trim the film around the outer circle. Align both crosses. Turn one slot at a time. At the right-hand reading point, the inner and outer tracks encode A and B, with clear = 1. Clockwise rotation reads 00 → 01 → 11 → 10. Reverse to invert the sequence.

## Architecture and verification

`geometry.js` computes paths in millimeters. A 360° turn has 4N sectors. The mask opens a centered fraction of one sector per period. Two 50% duty tracks are shifted by one slot. `frames.js` draws or imports 1800² sources. `app.js` composes the preview. `print.js` serializes the exact vector openings and clipped images to A4 SVG.

Run `node --test` with Node.js 20+. These tests check all supported period counts, minimum aperture, quadrature and print dimensions. In a browser inspect the base and mask separately, turn four steps and compare the return point. The core stays static where a slit would be narrower than three nominal printer dots, with at least a 6 mm radius. For displacement e and angular clearance α per side, radii below e / sin α may cross a neighboring frame. This is a worst-case centered-slot estimate, not a sensor accuracy specification. Rasterizer quality, ink opacity, registration, diffraction and printer scaling require testing on physical media. Future extensions include a calibration sheet and measured optical pulse import.

## 中文指南

打开 `index.html`，可直接慢转样例，也可以选一张照片加雨，或选按文件名自然排序的四张图。每张 PNG、JPEG 或 WebP 上限 16 MiB、2,000 万像素，居中裁成正方形。图片在本机处理。底图 SVG 会嵌入四幅完整的方形图像，分享时请留意被裁切路径遮住的内容。

同一套参数下分别导出两张 A4 SVG。白纸印底图，适配打印机的透明胶片印黑色遮片。使用实际尺寸 100%，用尺分别核对 50 mm 标线。沿遮片外圈裁切，中心十字重合。30 周期时顺时针转 3° 换一帧，转 12° 返回原帧。正右侧内轨 A、外轨 B 以透光为 1，读到 00、01、11、10，反转则次序相反。可用于开放日互动、光学编码器教学和动态卡片。

`geometry.js` 生成毫米单位的扇区与双轨光栅。`frames.js` 生成图像，`app.js` 合成预览，`print.js` 输出 SVG。Node.js 20+ 下运行 `node --test` 验证分槽、相位与版面。中心至少留 6 mm 静态半径，开口小于三个标称打印点的位置也不参与运动。机构偏心仅模拟预览，读码以理想对中为准。尚需实物检查对位、透光与缩印，后续可加入校准页与真实光传感器波形对比。
