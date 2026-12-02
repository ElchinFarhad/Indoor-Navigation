# Field test

Simulations and unit tests show that the positioning logic is right. Only walks
with real phones in a real place show how *accurate* it is. The field-test mode
turns each walk into numbers, so that tuning is based on measurements.

## Turning it on

Open the app with `?fieldtest=1`, for example

    https://elchinfarhad.github.io/Indoor-Navigation/?fieldtest=1

The setting is remembered on the phone; `?fieldtest=0` turns it off. During
navigation a dark **Test · n** button appears bottom left (`n` = measurements so far).

## What is measured

| Measurement | How | What it says |
|---|---|---|
| **Checkpoint** | Stop at a marker *without* scanning it, tap **Test → Checkpoint**, then tap that marker on the map. The position is not changed. | Position error after walking on sensors only. |
| **Marker scan** | Recorded by itself whenever a marker corrects the position after a walk. | Position error and **heading error** just before the fix, after how many steps and metres. |

Every entry also stores the app's own accuracy estimate, the heading, and what the
phone's orientation sensor delivers:

- `absolute`: the `event.absolute` flag of `deviceorientation` (`true` = compass based);
- `rejectedSteps`: bounces the app rejected as shaking or not walking, since navigation started;
- `headingSource`: `orientation` (relative, gyroscope based, used as it is), `gyroscope`
  (compass-based readings, turns taken from the raw gyroscope instead) or `compass`
  (compass-based readings and no gyroscope: turns can jump near metal).

## A test walk

1. Choose a route of 40–100 m with two or three turns, between markers.
2. Scan the first marker, then put the phone in the hand as a shopper would and walk.
3. At each marker on the way: first a **Checkpoint** (tap the marker on the map), then
   scan it, so the walk restarts from a known point.
4. Repeat the same route: phone in the hand, phone on a trolley, past the fridges and the
   metal shelving, at a busy hour.
5. **Test → Download report** (JSON, with a summary) or **Download CSV** (one row per
   measurement), and send the file.

Use several phones: at least one recent and one older iPhone, and two or three Android
phones from different makers. Write down the phone model if the report is renamed.

## Reading the results

The panel shows a summary; the report holds the same:

- **Error (median / max)** at checkpoints. A median under 2 m and a maximum under 4 m
  at aisle ends is good enough to find a shelf section.
- **Drift per 10 m**: position error found by marker scans, per 10 m walked. It says how far
  apart markers can be: with 0.5 m per 10 m, a marker every 40 m keeps the error near 2 m.
- **Heading error at markers**: large values (over 15°) point at gyroscope drift or at a
  marker whose sticker is turned; compare walks to tell them apart (the same marker always
  off by the same angle = the sticker).
- **Orientation sensor**: if any phone reports `compass`, its walks near fridges will be the
  worst ones; those phones are the reason the gyroscope path exists.

## Privacy

The log stays on the phone (browser storage, one log per store) until **Clear** is tapped
or the stored data is deleted from the Privacy page. It holds positions on the store map,
step counts and headings: no camera images, no location outside the store, no
identifiers. The downloaded JSON includes the browser's user-agent string, so that results
can be grouped by phone model.
