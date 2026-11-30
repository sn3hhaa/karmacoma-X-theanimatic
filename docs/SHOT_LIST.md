# Shot list

Twelve shots, 2.5 s each, 30.0 s total, hard cuts in storyboard order, no fades. Identical for both
versions. Full motion direction per shot is in [`prompts/shared/shots.json`](../prompts/shared/shots.json);
the compiled prompts are in [`prompts/pencil/PROMPTS.md`](../prompts/pencil/PROMPTS.md) and
[`prompts/animated/PROMPTS.md`](../prompts/animated/PROMPTS.md).

Each shot is generated as one 3 s clip (the model's minimum) and trimmed to 2.5 s (source window
0.0–2.5 s). Per-version overrides go in [`scripts/editing/edl.json`](../scripts/editing/edl.json). Footage is
never retimed.

| Shot | Edit time | Type | Storyboard | Action | Camera |
|---|---|---|---|---|---|
| SH0010 | 00:00.0–00:02.5 | CU | Eren's eye. Titan silhouette reflected. | Pupil tightens; reflected Titan grows slightly | Very slow push-in |
| SH0020 | 00:02.5–00:05.0 | WS | Wall and city at dawn. Scouts watch ahead. | Three Scouts watch; cloaks ripple; steam off the Titan | Slow forward dolly, gentle rise |
| SH0030 | 00:05.0–00:07.5 | CU | Mikasa adjusts her scarf. | Pulls scarf up over her chin; eyes lower, then return | Static, barely perceptible push |
| SH0040 | 00:07.5–00:10.0 | CU | Levi draws his blades. | Draws the blade along the diagonal; glint travels down the steel | Slow tilt along the arm |
| SH0050 | 00:10.0–00:12.5 | CU | Armin looks up. Colossal Titan emerges. | Eyes widen; the Titan's head rises behind the wall in steam | Slow tilt up, gentle push |
| SH0060 | 00:12.5–00:15.0 | WS | Scouts launch with ODM through the city. | Scouts swing forward on wires; gas trails | Forward tracking with the centre Scout |
| SH0070 | 00:15.0–00:17.5 | CU | Mikasa in mid-flight, focused. | Hair and scarf whip; steady stare; slight bank | Travels with her |
| SH0080 | 00:17.5–00:20.0 | MS | Levi spins toward the Titan's nape. | Tight rotation toward the nape, blades leading | Slight arc following the spin |
| SH0090 | 00:20.0–00:22.5 | CU | Eren transforms. Steam bursts. | Arches back and roars; steam and debris burst outward | Slow low-angle push, brief controlled tremor |
| SH0100 | 00:22.5–00:25.0 | WS | Eren Titan faces a towering Titan. | Heavy breath, slight lean; steam and ash drift | Slow push over the shoulder |
| SH0110 | 00:25.0–00:27.5 | MS | Eren, Mikasa, Levi and Armin. Ready. | Chins lift, eyes narrow, cloaks billow | Slow push, slight tilt up |
| SH0120 | 00:27.5–00:30.0 | WS | Scouts charge forward. Flag in the wind. | Scouts run toward the low sun; the flag snaps | Low forward tracking |

<p align="center"><img src="media/storyboard_panels.jpg" alt="The 12 extracted storyboard panels" width="100%"></p>
