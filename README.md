<h1 align="center">KARMACOMA — THE ANIMATIC</h1>

<p align="center">
  An unofficial <i>Attack on Titan</i> fan animatic made for Massive Attack's "Karmacoma": one 12-shot storyboard,<br>
  animated twice — as a rough digital-pen storyboard and as cinematic 2D anime — with Kling v3 on GMI Cloud.
</p>

<p align="center">
  <img src="docs/media/pencil_hero.jpg" alt="Pencil version — the four Scouts" width="440">
  <img src="docs/media/animated_hero.jpg" alt="Animated version — the four Scouts" width="440">
</p>

<p align="center">
  <a href="docs/SHOT_LIST.md">Shot list</a> ·
  <a href="docs/ASSET_CREDITS.md">Credits and rights</a>
</p>

| Length | Resolution | Shots | Versions | Models | Audio |
|---|---|---|---|---|---|
| 30 s each | 1920×1080, 16:9, 24 fps | 12 × 2.5 s | 2, delivered separately | Kling v3 Omni · Kling v3 image-to-video | silent masters |

## The film

Dawn over the wall. Eren's eye holds the reflection of a Titan. The Scouts watch from the rooftops; Mikasa
pulls up her scarf; Levi draws. Armin looks up as the Colossal Titan clears the wall. Then the launch: ODM
wires across the city, Mikasa in flight, Levi spinning for the nape. Eren transforms in a burst of steam
and his Titan squares up to the giant across the city. Four of them, ready. The Scouts charge under the
Wings of Freedom.

Same storyboard, same shots, same order — two looks, made to be cut together storyboard-versus-final.

**Pencil — digital-pen storyboard.** Loose black brush-pen lines on white paper, scribbly grey construction
lines, flat lilac on the subject.

<p align="center">
  <img src="docs/media/pencil_SH0060.gif" alt="Pencil — the Scouts launch through the city" width="400">
  <img src="docs/media/pencil_SH0070.gif" alt="Pencil — Mikasa in flight" width="400">
</p>

**Animated — cinematic 2D anime.** Cel-shaded characters, painted backgrounds, Attack on Titan colours:
golden dawn light, brown leather and green Survey Corps cloaks, grey stone, white Titan steam.

<p align="center">
  <img src="docs/media/animated_SH0060.gif" alt="Animated — the Scouts launch through the city" width="400">
  <img src="docs/media/animated_SH0070.gif" alt="Animated — Mikasa in flight" width="400">
</p>

<details>
<summary><b>Contact sheets — one frame from each of the 12 shots</b></summary>
<br>
<img src="docs/media/storyboard_panels.jpg" alt="Storyboard" width="100%"><br>
<img src="docs/media/pencil_contact_sheet.jpg" alt="Pencil version" width="100%"><br>
<img src="docs/media/animated_contact_sheet.jpg" alt="Animated version" width="100%">
</details>

## How it was made

| Stage | Approach |
|---|---|
| Storyboard | One approved 12-panel sheet, cropped losslessly into `SH0010`–`SH0120`. It sets the story, framing and action for both versions. |
| Shot direction | `prompts/shared/shots.json`: per-shot action, camera, environment, light, what must not change. Both versions compile their prompts from it. |
| Pencil first frames | Each panel redrawn as a rough digital-pen sketch in ChatGPT, using the author's style references ([prompts](prompts/pencil/CHATGPT_SKETCH_PROMPTS.md)), then fitted to 16:9. |
| Pencil video | **Kling v3 image-to-video** animates each sketch as its first frame, so the hand-drawn look holds from frame one. |
| Animated video | **Kling v3 Omni** takes the storyboard panel as a composition reference and renders the shot as 2D anime in an Attack on Titan palette described in the prompt. |
| Edit | FFmpeg: a 2.5 s window from each 3 s clip, 1920×1080 at 24 fps, hard cuts in storyboard order, no bars, labels or fades — clean masters for the final cut with music. |

## Models and cost

All generation ran on [GMI Cloud](https://gmicloud.ai) in standard mode (720p), 3 s per clip, audio off.
Billed at $0.084 per second, which is $0.25 per clip.

| | Model | Clips | Cost |
|---|---|---|---|
| Pencil | `kling-v3-image-to-video` | 12 | $3.02 |
| Animated | `kling-v3-omni` | 12 | $3.02 |
| **Final videos** | | **24** | **$6.05** |

Finding the two looks took more passes than the final 24: 73 clips were generated over the whole project,
about **$18.40** in total. Failed requests were refunded. Every job is logged in
[`work/gmi/ledger.csv`](work/gmi/ledger.csv).

## Run it

Requires Node 20+ and FFmpeg on `PATH`. Copy `.env.example` to `.env` and add a GMI API key.

```bash
npm run panels                                       # crop the 12 storyboard panels
npm run prompts                                      # compile both versions' prompts
npm run gmi:check                                    # free: verify key, live models and prices
npm run generate -- --version animated --dry-run     # build payloads, no network
npm run generate -- --version animated --approve animated   # paid: 12 clips
npm run generate -- --version pencil --approve pencil       # paid: 12 clips (needs assets/storyboard/sketch/)
npm run edit -- --version pencil                     # 30 s master to output/final/
npm run edit -- --version animated
npm run previews -- --version pencil                 # README stills and GIFs into docs/media/
```

No paid call runs without `--approve <version>`; shots already generated are never resubmitted, and failed
shots are only retried when named with `--retry`.

## Repository layout

```
assets/storyboard/   master storyboard, 12 panels, and the 12 pencil sketch first frames
assets/references/   style references (the reference video itself is not committed)
prompts/shared/      shots.json — shot direction shared by both versions
prompts/pencil/      pencil style template, compiled prompts, ChatGPT sketch prompts
prompts/animated/    animated style template and compiled prompts
scripts/             panel extraction, GMI client, generator, ledger, FFmpeg edit, previews
work/gmi/ledger.csv  every generation job and its cost
docs/                shot list, credits, media
```

`output/` (clips and final videos) and the rest of `work/` are generated locally and not committed.

## Credits and licence

- Direction, storyboard and edit: [@sn3hhaa](https://github.com/sn3hhaa), built with Claude Code.
- **Unofficial fan work, not an official trailer.** *Attack on Titan* and its characters belong to Hajime
  Isayama, Kodansha and their respective rights holders, who do not endorse this project.
- "Karmacoma" is copyrighted music by Massive Attack. No song file is in this repository; the videos here are
  silent and the music is added separately from a licensed source.
- Style reference images belong to their owners; see [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md).
- No open-source licence has been chosen; all rights in the original code reserved by the author until one is.
