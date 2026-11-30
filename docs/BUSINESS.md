# Locoo for stores

*Italian version: [BUSINESS.it.md](BUSINESS.it.md). Technical documentation: [ARCHITECTURE.md](ARCHITECTURE.md).*

Locoo guides shoppers inside a store to the department, shelf or product they are looking
for, on their own phone, in the browser. No app to install, no hardware in the store
except small QR stickers.

This document is for store managers and decision makers. It says what Locoo does, what it
needs from the store, how a pilot works, and what is not proven yet.

---

## 1. The problem

In a large store:

- **Shoppers can't find products.** They walk up and down, ask, or give up. A product that
  isn't found isn't sold.
- **Staff get interrupted.** "Where is…?" questions take time away from shelves and
  service.
- **Offers go unnoticed.** Promotions only work if people find them in the store.

## 2. What Locoo does

1. The shopper scans a **QR code** at the entrance (or at any aisle end). The phone opens
   Locoo in the browser.
2. They **search** for a product or department, or write a **shopping list**.
3. Locoo plans the **shortest route** through all the stops, ending at the checkout.
4. The phone **guides** them: arrows over the camera image, a live map, and spoken
   directions, in Italian or English.

## 3. How it works, in plain words

- **Where am I?** The QR code tells the phone exactly where it is and which way it is
  facing.
- **While walking**, the phone's own motion sensors count steps and notice turns, the way
  a fitness app counts steps. The position moves along the aisles on the store map.
- **Small errors are corrected** automatically when the camera sees another QR code, and
  the shopper can scan one at any time.
- **Everything is worked out on the phone.** No camera image and no position is sent
  anywhere.

The map and the product list are prepared from the store's data and published as a small
set of files. When a product moves, one line changes in a spreadsheet; the map is not
touched.

## 4. Why it is different

| | Locoo | Typical alternatives |
|---|---|---|
| App to install | No, works in the browser | Usually yes |
| Hardware in the store | QR stickers only | Bluetooth beacons, cameras, Wi-Fi equipment |
| Registration | None | Often an account |
| Shopper data | Stays on the phone | Often collected |
| Cost to start | Free pilot | Installation project |

## 5. What the store provides

**Needed to start**
- A **floor plan** with the departments of each aisle (PDF or photo is enough), or
  permission to survey it.
- **Permission to place QR stickers** at agreed points, normally at aisle ends.
- **One contact person** in the store.

**Optional, makes it better**
- Product list: EAN code, name, category (an Excel file is fine).
- Product positions (planograms).
- The current flyer offers.
- Logo and colours for a branded version.

Data from the store is used only for the store's version of Locoo and treated as
confidential.

## 6. The pilot

A free pilot in one area of the store chosen together (for example 3–4 aisles).

| Phase | What happens | Indicative duration |
|---|---|---|
| 1. Survey and data | Floor plan, departments and QR positions, checked in the store | 1–2 weeks |
| 2. Preparation and test | A dedicated version, tried first by staff | 1–2 weeks |
| 3. Pilot with shoppers | In the agreed area | about 4 weeks |
| 4. Evaluation | Results against the agreed criteria; decision together | 1 week |

Durations depend mostly on how quickly the floor plan is available.

### How success is measured

Agreed with the store before the start:

| Goal | How it is measured |
|---|---|
| Shoppers find products faster | Completed searches and routes, as aggregate counts* |
| Fewer "where is…?" questions to staff | Staff opinion, before and during the pilot |
| The app is easy to use | Short questionnaire for shoppers who try it |
| Accurate guidance | Position error measured on test walks with several phones (field-test mode) |
| Offers are more visible | Views of offers, once that feature exists* |

\* Not built yet; see section 9.

## 7. Privacy

- No registration, no account, no advertising, no tracking cookies.
- The camera image is analysed on the phone to read QR codes. Nothing is recorded or sent.
- The position and the route are computed on the phone. Neither the store nor the operator
  can see where a shopper is.
- The phone downloads the app and the store map from a web server (EU hosting is
  possible), which sees the usual technical data of any web request (IP address, time,
  browser type).
- A privacy notice is built into the app (Italian and English), with the operator's
  details and how to delete what the phone stores.

Any future statistics for the store (section 9) would be aggregate counts without
identifiers, and would be agreed with the store's data protection officer first.

## 8. Cost

The pilot is free. A commercial model is not fixed yet; options to discuss after a
successful pilot:

- a monthly fee per store, including data updates and support;
- a one-off setup per store plus a lower monthly fee;
- a branded version in the store's own app or website.

## 9. Where it stands today: honest limits

**Working and tested in simulation and automated browser tests**
- QR start, step and turn tracking, automatic corrections at other QR codes.
- Search, shopping list, best route through several stops, checkout last.
- Arrows on the camera image, map, voice in Italian and English.
- Store data format with location codes and spreadsheets; validation of the data.
- Demo with real public data for a Carrefour store (outline from OpenStreetMap, products
  from Open Food Facts). The aisle layout in the demo is invented.

**Not proven yet**
- **Never used in a real store with real shoppers.** Accuracy on real phones, near fridges
  and metal shelving, with trolleys and crowds, is not measured yet. That is what the pilot
  and the field-test mode are for.
- **Shaking the phone** no longer moves the position (strong, fast or swinging movements are
  filtered out), but a gentle shake at walking pace can still be taken for a few steps.
- **Open areas** (fresh produce, promotions islands) are tracked less well than aisles.

**Not built yet**
- Flyer offers in the app.
- Aggregate statistics for the store (searches, completed routes).
- An admin page for store staff to change product positions themselves (today: a
  spreadsheet).

## 10. Next steps

1. Choose the pilot area together.
2. Receive the floor plan of that area and permission for the QR stickers.
3. Agree on the success criteria and the dates.

---

*Locoo started as a thesis project at Politecnico di Torino ("Indoor Navigation Based on a
Plain Browser"). Live demo: https://elchinfarhad.github.io/Indoor-Navigation/*
