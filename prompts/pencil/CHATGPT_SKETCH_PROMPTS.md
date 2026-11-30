# Sketch first frames — ChatGPT prompts

Pencil version v4. The author redraws each storyboard panel in the rough digital-pen sketch style with
ChatGPT image generation (outside this pipeline). Those 12 drawings become Kling's first frames, so the
video keeps that exact look. Composition still comes from the original storyboard.

## How to do each shot

1. New ChatGPT chat, or reuse one chat for all 12.
2. Attach **two images**:
   - the storyboard panel: `assets/storyboard/panels/SH00X0.png`
   - the style reference: `assets/references/pencil/pencil_ref_04.png` (the boot frame)
3. Paste the master prompt below, replacing `{SUBJECT}` with that shot's subject from the table.
4. Save the result as `assets/storyboard/sketch/SH00X0.png` (same shot ID).

## Master prompt

```
Redraw the FIRST image (an Attack on Titan storyboard panel) in the exact drawing style of the SECOND image.
Keep exactly the same composition, camera angle, framing, characters, poses and action as the first image.
Change only the drawing style.

Style, exactly like the second image: a rough digital storyboard sketch made with a brush pen on a plain white
page. Loose, fast, overlapping black sketch strokes, visible construction lines, uneven line weight, unfinished
edges. Background mostly white with thin, scribbly grey perspective and construction lines and very little detail.
Fill ONLY {SUBJECT} with one flat pastel lilac colour plus one flat darker lilac shadow shape. Everything else
stays black lines, grey lines and white paper.

No other colours. No gradients, no texture, no shading detail, no anime colouring, no painting.
No text, no numbers, no shot label, no REC dot, no timecode, no battery icon, no camera frame, no black bars.
Wide landscape image, drawing fills the whole frame.
```

## Shots

| Shot | Attach panel | `{SUBJECT}` |
|---|---|---|
| SH0010 | `panels/SH0010.png` | the eye and the skin around it |
| SH0020 | `panels/SH0020.png` | the three Scouts on the rooftop |
| SH0030 | `panels/SH0030.png` | Mikasa (her face, hand and scarf) |
| SH0040 | `panels/SH0040.png` | Levi (face, arm and cloak) |
| SH0050 | `panels/SH0050.png` | Armin |
| SH0060 | `panels/SH0060.png` | the centre Scout flying away from camera |
| SH0070 | `panels/SH0070.png` | Mikasa (face, hair and scarf) |
| SH0080 | `panels/SH0080.png` | Levi in mid-air |
| SH0090 | `panels/SH0090.png` | Eren's body |
| SH0100 | `panels/SH0100.png` | the Attack Titan in the foreground |
| SH0110 | `panels/SH0110.png` | the four Scouts |
| SH0120 | `panels/SH0120.png` | the flag and the nearest running Scouts |

## Checklist before saving each one

- Same framing as the storyboard panel. Characters in the same places, nothing added.
- Only white, black, grey and lilac.
- No text, labels or camera overlay.
- If one comes out too clean or too coloured, reply in the same chat with: "rougher, more sketch lines, fewer
  details, lilac only on {SUBJECT}".
