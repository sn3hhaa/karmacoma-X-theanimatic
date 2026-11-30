# Asset manifest

Every input, where it came from and what it is used for. Hashes are the first 12 hex characters of SHA-256.

## Storyboard (source of truth for story and framing)

| File | Size (px) | SHA-256 | Use |
|---|---|---|---|
| `storyboard/master/storyboard_master.webp` | 1672×941 | `85fcef1b8286` | Approved 12-shot master sheet |

Panels — lossless crops by `scripts/storyboard/extract_panels.mjs` (geometry in `scripts/storyboard/panel_geometry.json`).
Composition reference for the animated version.

| File | Size (px) | SHA-256 | Storyboard caption |
|---|---|---|---|
| `storyboard/panels/SH0010.png` | 405×212 | `61a6b566e78e` | CU – Eren's eye. Titan silhouette reflected. |
| `storyboard/panels/SH0020.png` | 405×212 | `608454ac26da` | WS – Wall and city at dawn. Scouts watch ahead. |
| `storyboard/panels/SH0030.png` | 405×212 | `1efb58045f66` | CU – Mikasa adjusts her scarf. |
| `storyboard/panels/SH0040.png` | 405×212 | `497a4a3d1251` | CU – Levi draws his blades. |
| `storyboard/panels/SH0050.png` | 405×209 | `4006dabf5de6` | CU – Armin looks up. Colossal Titan emerges. |
| `storyboard/panels/SH0060.png` | 405×209 | `d1f2af8afe93` | WS – Scouts launch with ODM through the city. |
| `storyboard/panels/SH0070.png` | 405×209 | `c1e7b891623b` | CU – Mikasa in mid-flight, focused. |
| `storyboard/panels/SH0080.png` | 405×209 | `361a83e40f48` | MS – Levi spins toward the Titan's nape. |
| `storyboard/panels/SH0090.png` | 405×215 | `90a02b9aa97b` | CU – Eren transforms. Steam bursts. |
| `storyboard/panels/SH0100.png` | 405×215 | `154343d81663` | WS – Eren Titan faces a towering Titan. |
| `storyboard/panels/SH0110.png` | 405×215 | `8ff50f2205d3` | MS – Eren, Mikasa, Levi and Armin. Ready. |
| `storyboard/panels/SH0120.png` | 405×215 | `2786967637e7` | WS – Scouts charge forward. Flag in the wind. |

## Pencil sketch first frames

The author's redraw of the storyboard in the rough digital-pen style, made with ChatGPT image generation
(`prompts/pencil/CHATGPT_SKETCH_PROMPTS.md`). Frames cropped from the sheet with `scripts/storyboard/sketch_geometry.json`.
First frame of every pencil shot.

| File | Size (px) | SHA-256 |
|---|---|---|
| `storyboard/sketch/sketch_master.webp` | 1671×941 | `3687f016d7db` |
| `storyboard/sketch/SH0010.png` | 392×248 | `4eafbb1d81c3` |
| `storyboard/sketch/SH0020.png` | 392×248 | `5261b5c3758a` |
| `storyboard/sketch/SH0030.png` | 392×248 | `fc97dbeb217e` |
| `storyboard/sketch/SH0040.png` | 392×248 | `422c0a37eac5` |
| `storyboard/sketch/SH0050.png` | 392×242 | `00ef7de7add1` |
| `storyboard/sketch/SH0060.png` | 392×242 | `50f2fc8ab6b3` |
| `storyboard/sketch/SH0070.png` | 392×242 | `e70fb90034cd` |
| `storyboard/sketch/SH0080.png` | 392×242 | `2dc1b8829e96` |
| `storyboard/sketch/SH0090.png` | 392×252 | `7f28a5fbf795` |
| `storyboard/sketch/SH0100.png` | 392×252 | `f56a309997d8` |
| `storyboard/sketch/SH0110.png` | 392×252 | `a64686c87ec5` |
| `storyboard/sketch/SH0120.png` | 392×252 | `0793a019e492` |

## Style references

Supplied by the author. Third-party images; style guidance only.

| File | Size (px) | SHA-256 | Use |
|---|---|---|---|
| `references/pencil/pencil_ref_01.png` – `04.png` | ~400–460 wide | — | Pen-storyboard style; `pencil_ref_04.png` is the reference attached to each ChatGPT redraw |
| `references/pencil/video_pen_back.png` | 720×322 | `84668319b3c7` | Frame from the reference video (pen storyboard) |
| `references/pencil/video_pen_doorway.png` | 720×322 | `233de6b29c68` | Frame from the reference video (pen storyboard) |
| `references/pencil/video_pen_face.png` | 690×280 | `991c59b915c1` | Frame from the reference video (pen storyboard) |
| `references/animated/animated_ref_01.png` – `05.png` | ~560–630 wide | — | Animated-look study |
| `references/animated/video_final_*_neutral.png` | 720×404 | `ef5e290455ed` · `67d43ac0cf75` · `abae63951fc4` | Final-film frames from the reference video, colour-neutralised |
| `references/video/reference_storyboard_vs_final.mp4` | 720×1280 | — | Reference video; local only, not committed |

Video frames are extracted by `scripts/references/extract_video_refs.mjs` (`video_refs.json`).
