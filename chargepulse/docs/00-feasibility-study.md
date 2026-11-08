# CHARGEPULSE: Feasibility Study and Challenge of the Idea

Version 0.1, 2026-11-08. Phase 1 (Feasibility) deliverable.
Evidence labels ([F], [F?], [A], [E], [H], [V]) are defined in `../README.md`.

---

## 0. Bottom line first

**Recommendation: CONDITIONAL GO.** The conditional part is narrow. Only a
low-cost, software-first validation phase is approved: about 90 days and a small
cash budget, described in section F. This is not approval to build the full
ecosystem.

Three conclusions drive this recommendation:

1. **A "universal smart cable" cannot do what the brief needs.** A cable sees
   voltage and current, not battery percentage. USB Power Delivery has optional
   battery-status messages, but whether phones actually answer them is
   undocumented, and we should assume they do not until tested. Several
   wattage-display cables are already on sale. Product A (cable) should be dropped
   as a lead product.
2. **The battery percentage has to come from the device's own software** (a
   phone app, OS automation, an OEM cloud API or an MDM agent). So the product is
   software-first by necessity. Hardware (the Hub) works only as an ambient
   notification surface.
3. **Every single-category market is already served.** Phones have OS features
   and dozens of free alarm apps. EVs have OEM apps, charging-network apps and
   aggregator APIs. Industrial fleets have Zebra, SOTI and EnerSys tooling. The
   only gap that looks open is the **cross-category, cross-brand, ambient view**:
   one glanceable place for "everything I own that is charging." Whether people
   will pay for that is unproven. Testing that is the job of the next 90 days.

Kill criteria are listed in section H. If they trigger, the answer becomes
NO-GO, and we say so.

---

## 1. Answers to the 12 discovery questions

### Q1. Is this a genuine market need?

**It is a real annoyance, but for phones and tablets it is not an unmet need.
For EVs it is real but already well served. For mixed industrial fleets there are
real pockets of need.**

- **Phones and tablets.** iOS Shortcuts has a personal-automation trigger,
  "Battery Level rises above X%" [F?] (third-party guides, and Apple's iOS 26
  Shortcuts notes refer to "When battery level rises above 50%"). Android has a
  crowded category of free "full battery alarm" apps [F] (e.g. Play/App Store
  listings, open-source `cjh0613/android-battery-alarm`). Both OSes also handle
  battery-care charging themselves (charge limits and optimized charging). The
  remaining pain is mainly *seeing* the state from across the room without
  picking up another screen. That pain is small.
- **EVs.** The pain is real at public DC chargers: idle fees, queueing and
  sessions that stop early. But OEM apps and network apps already notify users.
  Electrify America shows SoC for compatible EVs and sends session notifications
  [F] ([EA mobile FAQ](https://www.electrifyamerica.com/mobile-faq)). ChargePoint
  sends configurable push, email or SMS notifications [F]
  ([ChargePoint](https://www.chargepoint.com/resources/setting-chargepoint-notifications/)).
  What is left for an independent product is the case where a user drives
  several brands or uses several charging networks.
- **Industrial.** Single-vendor fleets already have tools. Zebra PowerPrecision
  Console gives "a centralized view of the health, state of charge and
  performance statistics" of device batteries [F?]
  ([Zebra fact sheet](https://devc-downloads.zebra.com/content/dam/zebra_dam/en/fact-sheet/powerprecision-console-fact-sheet-en-us.pdf)),
  and EnerSys Wi-iQ monitors forklift batteries over BLE [F]
  ([EnerSys](https://www.rermag.com/business-technology/media-gallery/21263735/enersys-wi-iq4-monitors-battery-operating-data)).
  The open question **[H]** is whether multi-vendor sites (scanners from vendor X,
  tablets from Y, robots from Z, forklifts from W) will pay for one readiness
  dashboard.

**Verdict:** The need is genuine but modest for consumers. Willingness to pay is
the main unknown, and it must be tested before any hardware tooling is paid for.

### Q2. How many existing products already solve parts of this?

Many. Section B lists 20+ verified products in 6 categories. Every part of the
brief exists today somewhere: LED or watt-display cables, battery alarm apps,
smart plugs with power thresholds, EV apps, EV data APIs and industrial battery
dashboards. **No single product combines all of them across categories**, and
that is the only white space we found.

### Q3. What is the most significant unmet need?

Ranked by our current hypothesis (all **[H]**, to be tested in interviews):

1. **Multi-vendor operational readiness** for SMB and mid-market sites: "which
   devices will be at 80% or more by 06:00 shift start?" Today this means
   checking several vendor consoles, or none at all.
2. **Cross-brand EV household or small fleet**: two cars from different OEMs,
   home and public charging, one alert policy ("tell me at 80% or if it stops").
3. **An ambient, phone-free glance** for families: a desk or kitchen light that
   shows everyone's devices. This is low value per user. It could be a
   differentiating feature but probably cannot carry a business on its own.

### Q4. Is a universal hardware product technically realistic?

**No.** The evidence:

| Data point | Can a cable or adapter in the power path get it? | Why |
| --- | --- | --- |
| Charging power (W), V, A | **Yes** | Shunt or Hall sensor plus ADC. Already sold in watt-display cables [F]. |
| "Charging active" | Mostly | Current above a threshold. Ambiguous when the device is also powering its screen. |
| "Probably near full" | Unreliable | Phones taper current near full, but also during thermal throttling, optimized charging (holding at 80%) and trickle. Heuristic only. **[V]** |
| Battery % (SoC) | **No (assume)** | SoC is computed by the device's fuel gauge and kept inside the device. USB PD 3.x defines optional `Get_Battery_Status` / `Battery_Status` messages, but phone support is not documented. Treat it as absent until tested on real devices. **[V]** |
| Device identity | Partly | PD source/sink capabilities and (rarely) Discover Identity. A brand can sometimes be inferred, but the exact device cannot. |
| Battery temperature | **No** | The cable can sense its own connector temperature, not the cell temperature. |
| Wireless (Qi) charging | Pad-side power only | Qi in-band data is between the pad and the receiver. Third parties cannot read the phone's SoC from it. |
| EV battery % | **Only via the vehicle or the charger's comms** | In DC charging the EV can report SoC to the charger (DIN 70121 / ISO 15118), and OCPP has a `SoC` measurand, *if the charger reports it* [F] ([AmpControl OCPP guide](https://www.ampcontrol.io/ocpp-guide/how-to-send-ocpp-meter-values-with-metervalues-req)). AC charge points generally do not get SoC [F?] ([openHAB note](https://community.openhab.org/t/ocpp-5-2-0-0-6-0-0-0/169925)). |

A cable that answers "what is my battery %" across Android, iOS and wearables
cannot be built from power measurements. The **universal part has to be the
software data model and notification layer**, with each data source plugged in
through an adapter. This is the modular architecture the brief already asks for.

### Q5. Hardware-first or software-first?

**Software-first.** The reasons:

- The SoC comes from software on the device or from cloud APIs (Q4).
- Hardware brings certification cost (CE/RED including the EN 18031 cybersecurity
  requirements, FCC, UKCA, Bluetooth SIG listing, Turkish BTK), inventory and
  returns. That only makes sense once demand is proven.
- Software lets us test willingness to pay with near-zero marginal cost.

Hardware stays in the plan as a **thin ambient display (the Hub)** built on a
pre-certified radio module. The value is in software. Hardware is the
"physical notification" surface that sets us apart from yet another app.

### Q6. Which device category is the best MVP?

**Android phones and tablets**, with an **ESP32-based Hub** as the output device.

| Criterion | Android | iOS | Wearables | EV | Industrial |
| --- | --- | --- | --- | --- | --- |
| Real SoC available to a third-party app | Yes (`BatteryManager`, sticky `ACTION_BATTERY_CHANGED`) [F] ([Android docs](https://developer.android.com/training/monitoring-device-state/battery-monitoring)) | Only while the app runs (`UIDevice.batteryLevel`). Background is limited. The Shortcuts automation path still needs testing **[V]** | Mostly no for Apple Watch and AirPods (no public API). Some BLE devices expose the BLE Battery Service **[V]** | Yes via OEM or aggregator APIs, paid per vehicle | Vendor-specific (MDM, OEM APIs) |
| Background reliability | Good with a foreground service, but OEM battery savers (Xiaomi, Huawei, Samsung) kill apps **[V]** | Weak | n/a | Cloud, good | Good |
| Cost to prototype | Very low | Low | Low | Medium (API fees, a real car) | Medium (pilot site) |
| Time to first demo | Days | Weeks | Unclear | 2–4 weeks | Months |

Android is the fastest way to a **real** prototype with no simulated data. iOS
follows as soon as the Shortcuts/App Intents route is confirmed on real devices.

### Q7. Is EV a better commercial starting point?

**Not as a hardware starting point, and not as a solo consumer app.** The
reasons:

- **Safety and certification.** Any device in the AC or DC power path needs
  IEC 61851 / UL 2594-class certification. The brief already forbids
  uncertified high-voltage intermediaries, and we agree.
- **Data access costs money and can be withdrawn.** Tesla's Fleet API moved to
  pay-per-use. Reported late-2024 rates were $0.002 per vehicle-data request and
  $0.0001 per streamed signal, with a $10/month account credit [F?]
  ([Tesla billing docs](https://developer.tesla.com/docs/fleet-api/billing-and-limits),
  [Teslemetry](https://teslemetry.com/blog/tesla-fleet-api-pay-per-use)). Third-party
  apps (Teslascope) said polling costs would be "7.5 to 120.5 times" their monthly
  revenue [F?]. A consumer app at €2–5/month cannot absorb per-request polling.
- **Aggregators exist and target B2B**: Smartcar (about 36–39 brands, usage-based
  per-vehicle pricing [F?]) and Enode ("45+ EV brands", battery level, charge
  rate, time remaining, plug state [F?] ([Enode](https://enode.com/use-cases/electric-vehicles))).
  They are also our most likely suppliers. Building on them is fast, but their
  margin sits on top of ours.
- **The regulation tailwind is EU-only and still settling.** The EU Data Act has
  applied since 12 Sept 2025 and gives users the right to share connected-product
  data with third parties. Its access-by-design obligations cover products placed
  on the market after 12 Sept 2026, and data holders may charge "reasonable
  compensation" [F?] ([Volvo Group Data Act page](https://www.volvogroup.com/en/tools/data-act.html)).
  This helps in time, but it does not make access free today.

**Conclusion:** EV is the most valuable category to *add* (Phase 3) on top of an
aggregator API, for B2B small fleets where a per-vehicle fee is acceptable. It is
not where we should start.

### Q8. What is the cheapest functional prototype?

About **US$25–60 in parts**, and it is real, not simulated:

- ESP32-C3 dev board (BLE 5 and Wi-Fi), a strip or ring of 8–12 WS2812B RGB LEDs,
  a passive piezo buzzer, a USB-C power cable and a 3D-printed or cardboard
  diffuser.
- An Android app (Kotlin) that reads `BatteryManager` and pushes SoC and charging
  state to the hub over BLE GATT, and fires local notifications at thresholds.
- No backend at first. The phone talks to the hub over BLE on the local network.

Section F has the full budget.

### Q9. Which existing technologies can accelerate development?

| Need | Accelerator | Why |
| --- | --- | --- |
| Hub firmware | ESP-IDF (FreeRTOS) with NimBLE. Alternative: Zephyr on nRF52/53 | Cheap module with Wi-Fi and BLE, pre-certified modules, secure boot v2, flash encryption and OTA built in |
| Smart-home reach | Home Assistant, Matter (later) | HA already exposes phone battery sensors (Android updates every minute while charging with "fast while charging" [F] ([HA companion docs](https://companion.home-assistant.io/docs/core/sensors))). A CHARGEPULSE HA integration gives early adopters at no cost to us |
| EV data | Enode or Smartcar, Tesla Fleet Telemetry | One integration covers dozens of OEMs |
| Charger data | OCPP 1.6J / 2.0.1 via a CSMS partner, or open-source tools (evcc, SteVe) for lab testing | Avoids hardware in the high-voltage path |
| Industrial | MDM APIs (SOTI, Zebra, Android Enterprise / Intune), MQTT, OPC UA | Vendors already collect SoC. We normalize it |
| Backend | FastAPI + PostgreSQL + an MQTT broker (EMQX/Mosquitto) + Redis | Small, well-understood stack |
| Mobile | Kotlin first, then Flutter *or* native Swift (decision ADR-003) | BLE and background behavior need native-level control. Cross-platform code must not hide it |

### Q10. What are the most significant patent risks?

Section C has the details. In short:

- The **basic concepts are old and crowded with prior art**: a cable that lights
  up or changes color with charge level; a charger telling a phone a wearable's
  battery level; sending charging info to a mobile terminal; remote alerts at a
  threshold. That is good for freedom to operate in general terms (old art
  limits how broadly anyone can claim), but bad for our own patentability of
  basic features.
- The **highest specific risk** is in the multi-device charging UI and
  charger-to-phone status patents (e.g. US 10,951,043 / US 12,095,294,
  "Multi-device charging user interface"). Some of these are recent and may be
  held by large platform companies. Assignees and legal status must be verified
  by counsel.
- A **freedom-to-operate opinion from qualified counsel is required before
  shipping hardware** with LED color mapping, and before launching any
  charger-integrated feature.

### Q11. What is the strongest defensible competitive advantage?

Plainly: **at the start, there is very little.** LED cables, alarm apps and
EV notifications are all easy to copy. The advantages that *could* become
defensible over time:

1. **A normalized charging-state data model plus adapters** across consumer,
   EV and industrial sources: integration breadth, built over years. This works
   like Plaid or Smartcar for "charging readiness."
2. **Charging-curve intelligence.** An estimated time-to-target and
   anomaly detection ("this scanner charges 40% slower than its peers"), trained
   on cross-vendor session data that single-vendor tools do not have. This is
   the most plausible area for patents (section C.4).
3. **B2B workflow lock-in.** Shift-readiness reports and alerts wired into the
   customer's operations.

The ambient Hub on its own is **not** a moat.

### Q12. Can this become a scalable international company?

**Possibly, but probably not as a consumer-hardware company.** A path that
scales exists if CHARGEPULSE becomes a **B2B / B2B2C charging-readiness API and
dashboard**, with consumer apps and the Hub as the funnel and showcase. The
consumer-only path (an app plus a €30–60 hub) looks like a low-margin
accessory business against free alternatives. Section E.3 shows the unit
economics behind this view.

---

## A. Product feasibility assessment

| Product family | Technical feasibility | Commercial feasibility | Decision |
| --- | --- | --- | --- |
| **A. Cable** | Watt/current display: easy, already commodity. Battery %: not feasible as a general capability | Weak: commodity at a low price, cheap competitors exist | **Drop** as a lead product. Revisit only if PD battery-status support proves real **[V]** |
| **B. Adapter** (inline USB) | Same physics as the cable. Adds a radio. Needs PD pass-through done safely (up to 240 W EPR) | Weak to medium | **Defer.** A power-meter accessory might later feed the "charging anomaly" feature |
| **B'. Smart plug** (mains) | Already exists (Shelly, Tapo etc. with power thresholds [F]) | We should *integrate* with them, not build our own | **Integrate**, do not build |
| **C. EV** | Feasible via OEM or aggregator APIs and OCPP partners. Never in the power path | Medium for B2B fleets. Weak for consumer because of per-vehicle API cost | **Phase 3**, software only |
| **D. Hub** | Easy (ESP32 + LEDs + buzzer + optional display) | Medium as a differentiator, weak as a standalone | **MVP output device** |
| **E. App** | Android: high. iOS: medium (background limits) **[V]** | Required for everything else | **Core MVP** |
| **Industrial** | Feasible via MDM, OEM APIs and MQTT. Integration work per vendor | Potentially strongest (B2B SaaS) **[H]** | **Discovery interviews now**, pilot in Phase 4 |

### Key technical blockers

1. **iOS background execution.** A third-party app cannot reliably sample battery
   level in the background. Candidate workaround: expose an App Intent
   (e.g. "Report battery to CHARGEPULSE") and have the user create Shortcuts
   personal automations at each threshold. **[V]** Check that iOS runs it
   without a confirmation prompt, the threshold granularity, and that network
   or BLE access works from the intent.
2. **Android OEM battery management.** Some OEM firmware aggressively kills
   foreground services. We need a test matrix across Samsung, Xiaomi, Huawei,
   Google and Oppo. **[V]**
3. **Huawei.** Recent HarmonyOS NEXT devices do not run Android APKs. That would
   need a separate native app and AppGallery distribution. **[F?]**
4. **Wearables.** There is no public API for Apple Watch or AirPods battery on
   iOS. On Android some earbuds expose the battery through Bluetooth (HFP/AVRCP
   indicators or the BLE Battery Service). Results will vary. **[V]**
5. **EV API cost and stability.** Pricing for OEM APIs and aggregators can
   change, and has changed before (Tesla 2024).

---

## B. Competitor landscape

Status labels: **Shipping** (verified listing or official page), **Reported**
(secondary source only), **Patent only**. Prices are left out where they were not
verified. Items marked "verify" need a check against the official site before
any external use.

### B.1 Smart / indicator cables (direct substitute for Product A)

| Company / product | Category | Capability | Status | Weakness = our opening |
| --- | --- | --- | --- | --- |
| Naztech DigiWATT | USB-C to C cable with LED wattage display, up to 240 W | Shows W only | Shipping [F?] | No SoC, no remote view |
| Plugable USBC-METER3 | USB-C extension with built-in watt meter | Shows W only | Shipping [F] ([B&H](https://www.bhphotovideo.com/c/product/1786927-REG/plugable_usbc_meter3_1mf_usb_c_extension_cable_with.html)) | Local display only |
| Adafruit / Pimoroni 100 W display cable | Watt display in the plug | W | Shipping [F] ([Pimoroni](https://shop.pimoroni.com/products/usb-c-to-usb-c-cable-w-100w-watt-display-2-meter-black-woven)) | Same |
| everActive (Electrokit) 60 W / 100 W | Cable with LCD | W | Shipping [F?] | Same |
| Generic "LED charge indicator" cables | Light on/off or color while charging | Current-based | Shipping (commodity) | "Full" detection is unreliable |

**Takeaway:** The cable category is commoditized and cannot show SoC. This
confirms the decision to drop Product A.

### B.2 Phone / tablet charge alerts (direct substitute for App + Hub)

| Product | Platform | Capability | Status |
| --- | --- | --- | --- |
| iOS Shortcuts "Battery Level" automation | iOS 14+ (immediate run on newer versions) | Speak or notify at chosen % | Built into the OS [F?] |
| OS charge limit / optimized charging | iOS, Android (Samsung, Pixel) | Stops at 80% etc. | Built into the OS |
| "Full Battery Alarm" style apps (many) | Android | Alarm at a % threshold | Shipping, mostly free with ads [F] |
| Battery Alarm – Charge Alert (Koci App) | iOS | Full-charge alert | Shipping [F] ([App Store](https://apps.apple.com/app/id1666860343)) |
| Home Assistant Companion app | iOS / Android | Battery level and charging-state sensors. Automations to any device or light | Shipping, open source [F] |
| Smart plugs with power metering (Shelly Plus Plug S etc.) | Mains | Low-power threshold, used as "done" signal | Shipping [F] ([evcc docs](https://docs.evcc.io/en/smartswitches/shelly-plug-s.md)) |

**Takeaway:** The free substitutes are good enough for most single-phone users.
Our edge would have to be the multi-device, ambient, zero-setup experience.

### B.3 EV charging apps and data platforms

| Company / product | Type | Capability relevant to us | Target | Status |
| --- | --- | --- | --- | --- |
| OEM apps (Tesla, Hyundai Bluelink, Kia Connect, BMW, Mercedes, VW, Renault, BYD …) | First-party | SoC, target, ETA, interruption alerts | Owners of that brand | Shipping. Detail varies by OEM, verify per OEM |
| Electrify America app | Network app | SoC for compatible EVs, session notifications | US public DC users | Shipping [F] |
| ChargePoint app | Network app | Configurable push, email, SMS notifications | Global network users | Shipping [F] |
| Tesla Fleet API / Fleet Telemetry | OEM API | SoC and charge state, pay-per-use | Developers | Shipping [F] |
| Smartcar | Aggregator API | SoC, range, charging status, start/stop (about 36–39 brands) | B2B (insurers, energy, fleets) | Shipping [F?] |
| Enode | Aggregator API | Battery level, charge rate, time remaining, plug state, "45+ EV brands", chargers incl. Zaptec | B2B (energy companies) | Shipping [F?] |
| Third-party Tesla tools (Teslemetry, TeslaFi, Teslascope, TeslaMate) | Consumer / prosumer | Charging logs, alerts | Tesla owners | Shipping. Pricing affected by Fleet API costs [F?] |
| ABRP, evcc (open source) | Route planner / home energy manager | Live SoC via OEM links. evcc controls OCPP and other chargers | Enthusiasts | Shipping |

**Takeaway:** For a single-brand driver, the OEM app is already good enough. Our
opening is a multi-brand household or small fleet, and the alert policy that sits
on top.

### B.4 Industrial battery and charging management

| Company / product | Capability | Status |
| --- | --- | --- |
| Zebra PowerPrecision Console / Device Diagnostics / VisibilityIQ | Fleet battery health and SoC for Zebra devices | Shipping [F?] |
| SOTI XSight / MobiControl | Multi-vendor MDM with device battery telemetry | Shipping [F?] (verify battery features) |
| Honeywell Operational Intelligence | Honeywell device fleet analytics including battery | Shipping (verify) |
| EnerSys Wi-iQ / Truck iQ / E Connect | Forklift battery monitoring over BLE, visible and audible alarms | Shipping [F] |
| Other forklift BMS telematics (lithium pack vendors) | SoC over CAN or cloud | Shipping (verify per vendor) |

**Takeaway:** Single-vendor coverage is strong. Our hypothesis is a
**cross-vendor "shift readiness" layer**, which reads from these tools
instead of competing with them. **[H]**

### B.5 Patent-only concepts (not products)

- Apple "glow-in-the-dark / green when full" cable concept, reported 2017 [F?]
  ([Ubergizmo](https://ubergizmo.com/2017/05/apple-patent-glow-in-the-dark-cables)).
  It is a patent and not a product.

### B.6 Research gaps (to close before any external use)

- Chinese, Korean and Japanese marketplaces (Tmall/JD, Coupang, Rakuten) for
  smart charging accessories. Not covered yet.
- The Turkish market: TOGG app capabilities, ZES / Eşarj / Trugo charging app
  notifications. Not covered yet.
- Verified prices for every row above.

---

## C. Preliminary patent landscape

**Disclaimer:** This is a preliminary prior-art scan from public search, not a
legal opinion. Applicants, dates, claims and legal status have **not** been
verified unless stated. No freedom-to-operate conclusion may be drawn from it.
Not finding an identical product or patent does **not** mean an invention can be
patented.

### C.1 Documents found

| # | Number | Title (as published) | Concept | Relevance to CHARGEPULSE | Still to verify |
| --- | --- | --- | --- | --- | --- |
| 1 | US 11,146,086 B2 (pub. US 2020/0303935) | Smart LED power cable | Lights on the cable show charge level and change color. "Fully lit" means full | **High** for Product A | Assignee, priority date, status, independent claims |
| 2 | US 8,704,673 | Cable structure with indicating function | Indicator in the plug, green when full, power supply stops | High for Product A | Same, plus expiry (likely older) |
| 3 | US 7,952,487 | Device charging | Cable LEDs light progressively as the device charges | Medium–high, prior art for "progress LEDs" | Likely expired or near expiry, verify |
| 4 | US 10,951,043 and US 12,095,294 | Multi-device charging user interface | Charger relays a wearable's battery status to a phone, which shows both | **High** for the multi-device UI and Hub | Assignee (possibly a major platform company), continuations, status |
| 5 | EP 3,975,379 A1 | Charging indicator for a wearable (title to verify) | Wearable with no display sends charge info to the charging unit, which shows it | Medium–high for Hub and wearables | Applicant, status |
| 6 | US 11,742,678 B2 | System and method for indicating information representing battery status of an electronic device | Device signals its battery status optically to the charger, which shows LEDs | Medium | Applicant, status |
| 7 | EP 3,806,284 A1 | (title to verify) | Device modulates power transfer to show charging state on the pad | Medium (wireless pads) | All fields |
| 8 | US 9,867,162 B2 / EP 3,107,183 | Device and method for providing notification on wireless charging state | Alerts when wireless charging is not working. Context-aware alert suppression | Medium (interruption alerts) | Assignee, status |
| 9 | EP 3,005,525 B1 | (device charging information, title to verify) | Charging info (time left, amount) sent to the user's mobile terminal on a trigger | **High** for the remote EV/charger notification concept | Applicant, status, claim scope |
| 10 | US 8,552,856 B2 | Low battery remote display system | Remote unit notifies a low battery over a wireless link | Low–medium, prior art | Status |
| 11 | US 2014/0379285 A1 | Systems and methods for remotely determining a battery characteristic | Detect a wireless signal, find the charge level, alert at a threshold | **High** prior art for threshold alerts | Whether granted, status |

Sources: USPTO full-text PDFs, Google Patents, EPO publication server and the
EPO Global Patent Index, found through public search (links are in the
research log, section I).

### C.2 Landscape reading

- **Crowded and old (prior art; probably low infringement risk for generic
  versions, low patentability for us):** LED or color charge indication on
  cables; threshold-based low or full battery remote alerts.
- **Active, potentially blocking areas (need FTO review):** multi-device
  charging UI (charger relays a wearable's status to a phone); charging info
  pushed to a mobile terminal (EP 3005525 B1); wireless-charging state
  notifications.
- **Searches not yet done:** CN (CNIPA), KR (KIPRIS), JP (J-PlatPat) and TR
  (TÜRKPATENT) on the same concepts; EV-specific searches on "target SoC
  notification", "charging session interruption alert" and "ETA to target SoC
  from OCPP data"; WIPO PATENTSCOPE family searches for each item above.

### C.3 Candidate invention areas for counsel to evaluate (not claims of novelty)

1. **Fusing several data sources into one estimate.** Combining device-reported
   SoC (sparse, delayed on iOS) with power data from the inline path (dense) to
   estimate SoC and time-to-target continuously between sparse reports, with a
   confidence value shown to the user.
2. **Cross-vendor charging-anomaly detection.** Comparing a device's charging
   curve with a population of the same model across vendors and sites.
3. **Readiness scheduling.** "Which assets will be at X% or more by time T",
   with alerts on predicted shortfalls before they happen, across
   heterogeneous sources (MDM, OCPP, OEM cloud).
4. **An ambient notification encoding** that maps many devices onto a single LED
   ring (position = device, hue = state, pulse = ETA), with how it degrades when
   data is stale.

The founders should keep dated invention records now. They must **not
publicly disclose** items 1–4 (pitch decks, crowdfunding, papers) before
counsel advises on filing. Many jurisdictions, including Europe, have no grace
period for public disclosure before filing.

---

## D. Technical architecture proposal

### D.1 Layered model (the "universal" part is in software)

```
 Sources (adapters)            Core platform                      Outputs
 ------------------            -------------                      -------
 Android app (BatteryManager)  ┐
 iOS app (App Intent/Shortcut) ┤                                 ┌ Mobile push (FCM/APNs)
 HA / Matter / smart plug      ┤  Ingestion ─► Normalizer ─►      ┤ Hub (BLE local / MQTT cloud)
 EV aggregator (Enode/Smartcar)┼─► (MQTT/HTTPS) ChargeState  ─►   ┤ Web dashboard (B2B)
 Tesla Fleet Telemetry         ┤               model + rules      ┤ Webhooks / API
 OCPP CSMS partner             ┤               + estimator        └ Audible / LED alerts
 MDM / OEM industrial APIs     ┘
```

**The normalized `ChargeState` record** keeps measured values separate from
estimated ones, which addresses the brief's "do not confuse kW with %" rule:

```
device_id, source, observed_at,
soc_percent?          (only if reported by the device/vehicle; never derived silently)
soc_source            ("device" | "vehicle" | "charger_iso15118" | "estimated")
power_w?, energy_kwh_session?, charging_state (idle|charging|full|interrupted|fault),
target_percent?, eta_minutes?, eta_confidence?, temperature_c? (+ what it measures)
```

### D.2 Communication per product family (at least three alternatives compared)

| Path | BLE | Wi-Fi + MQTT/TLS | HTTPS/WebSocket | Cellular | Choice |
| --- | --- | --- | --- | --- | --- |
| Phone to Hub (same room) | Low power, no account needed, works offline | Needs Wi-Fi onboarding | n/a | Overkill | **BLE** for the MVP |
| Phone to Hub (another room or away) | Short range | Via cloud broker | Via cloud | n/a | **Wi-Fi + MQTT over TLS** in Phase 2b |
| Cloud to App | n/a | n/a | Push (FCM/APNs) + REST | n/a | **Push + REST** |
| EV / OCPP / MDM to cloud | n/a | n/a | Vendor APIs, webhooks | n/a | **HTTPS / webhooks** |
| Industrial site gateway | Sensor-local | **MQTT** | OPC UA where the plant uses it | Optional backhaul | **MQTT**, OPC UA adapter if needed |

### D.3 Hub hardware candidates

| | ESP32-C3 / C6 (Espressif) | nRF52840 / nRF5340 (Nordic) | nRF7002+nRF5340 / ESP32-S3 |
| --- | --- | --- | --- |
| Radio | BLE 5 + Wi-Fi 4 (C6: also Wi-Fi 6, 802.15.4 for Thread/Matter) | BLE 5, 802.15.4, no Wi-Fi | BLE + Wi-Fi |
| Module cost (volume) [E] | ~US$1.5–3 | ~US$3–6 | ~US$4–8 |
| Security | Secure boot v2, flash encryption, DS peripheral | Arm TrustZone (53), CryptoCell | Strong |
| Ecosystem | ESP-IDF, large community | Zephyr / nRF Connect SDK, best BLE stack | Mixed |
| Fit | **Best for a mains-powered Wi-Fi + BLE hub** | Best for battery-powered BLE-only receivers | Overkill for the MVP |

**Recommendation:** ESP32-C3 for the prototype, and evaluate the ESP32-C6 for
the product (Matter/Thread future). Use a **pre-certified module** to reduce
radio certification work. Add an ATECC608-class secure element only if the DS
peripheral and flash encryption fall short of the threat model.

### D.4 Firmware

ESP-IDF (FreeRTOS) with NimBLE. Secure boot v2 and flash encryption in release
builds. A/B OTA partitions with signed images and rollback. Per-device keys
provisioned at the factory, with LE Secure Connections pairing. A watchdog plus
a fault LED pattern. Zephyr would be the choice if we moved to Nordic.

### D.5 Backend (Phase 2b+)

| Option | Pros | Cons |
| --- | --- | --- |
| **Python/FastAPI + PostgreSQL + EMQX/Mosquitto + Redis** | Fast to build, strong typing with Pydantic, good for estimator and ML work | Python concurrency needs care at scale |
| Node.js (NestJS) + same stores | One language with React Native | Weaker data and ML ecosystem |
| Managed IoT (AWS IoT Core + Lambda + DynamoDB) | Device auth and fleet tools included | Lock-in, costly to switch away from later |

**Recommendation:** FastAPI + PostgreSQL (TimescaleDB extension for session
time series) + a managed MQTT broker. Event-driven internally (a broker topic
per tenant). Deploy in the EU region first for GDPR.

### D.6 Mobile

| Option | BLE and background control | Speed | Verdict |
| --- | --- | --- | --- |
| Native Kotlin + native Swift | Best | Two codebases | **MVP: Kotlin only.** Swift for iOS once the App Intent route is confirmed |
| Flutter | Good via plugins, platform channels for edge cases | One codebase | Strong candidate for v1 UI, with native modules for battery and BLE |
| React Native | Good via native modules | One codebase | Equivalent to Flutter. Pick based on team skills |

Decision ADR-003 is deferred until after the Phase 2 Android prototype.

---

## Security and privacy baseline (applies from day one)

- **Threats:** a fake Hub collecting data; a malicious app writing to the Hub;
  location leaks from charging history (home and work charging patterns); a
  takeover of EV API tokens (some aggregators allow start/stop commands, so
  only request **read-only scopes**).
- **Controls:** LE Secure Connections with out-of-band or numeric pairing; mutual
  TLS for each device to the broker; signed firmware and secure OTA; OAuth 2.1 /
  PKCE for user accounts and passkeys where possible; RBAC for B2B tenants;
  an audit log; **data minimization** (location stored at "location label"
  granularity by default, no raw GPS; retention limits); encryption at rest.
- **Regulatory map (relevance, not compliance claims):**
  - GDPR: applies (charging history plus location is personal data). DPIA
    needed before the EV feature.
  - EU Radio Equipment Directive, cybersecurity delegated act (EN 18031-1/-2/-3):
    relevant to the Hub. [F?] Applicable since 1 Aug 2025 (to verify).
  - EU Cyber Resilience Act: vulnerability-reporting duties since
    11 Sept 2026, main obligations from 11 Dec 2027 [F]
    ([EC CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)).
    The Hub and the app are "products with digital elements". Plan an SBOM and a
    vulnerability-handling process now.
  - ETSI EN 303 645 and OWASP IoT Top 10: design baseline for the Hub.
  - ISO/IEC 27001 / 27701: relevant for B2B sales later. Not needed for the MVP.
  - EU Data Act: an opportunity for vehicle data access (section 1, Q7).

---

## E. MVP recommendation

### E.1 MVP definition: "CHARGEPULSE Home Alpha"

**In scope**

1. An Android app (Kotlin): registers the phone, reads SoC and charging state,
   per-device thresholds (e.g. 80/90/100), and notifies on start, threshold,
   full and unplugged-before-target.
2. A Hub prototype (ESP32-C3): a 12-LED ring, one segment per device; hue shows
   the state (charging, at target, interrupted); a buzzer for chosen events; BLE
   GATT with authenticated pairing.
3. Several phones → one Hub (a family scenario, up to 4 devices).
4. iOS technical spike (not a product): App Intent + Shortcuts automation,
   tested on 2+ iPhones.
5. A Home Assistant path for early adopters: the Hub subscribes to HA battery
   sensors over MQTT. This gives iOS coverage before our own iOS app exists.

**Out of scope for now:** cable, adapter, EV, cloud backend, accounts,
e-ink/OLED, enclosure tooling, certification.

### E.2 Validation goals for the MVP (what "success" means)

- Technical: end-to-end latency under 5 s on BLE; at least 95% of threshold
  events delivered over 7 days of overnight charging on 5 Android OEMs **[V]**.
- Customer: 30+ problem interviews (10 consumer multi-device households, 10
  multi-brand EV owners or small fleet managers, 10 warehouse or operations
  leads). 10+ alpha users running the Hub for 2 weeks; at least 40% still using
  it in week 2. At least 5 industrial or fleet leads agreeing to a paid pilot or
  a signed LOI **[H]**.

### E.3 Indicative unit economics (all [E], to replace with quotes)

| Item | Low | High | Notes |
| --- | --- | --- | --- |
| Hub BOM at 1k units (module, LEDs, buzzer, PCB, USB-C, enclosure, packaging) | US$9 | US$18 | +US$4–10 with a small display |
| Assembly, test, yield loss | US$2 | US$5 | |
| Certification spread over the first 5k units (CE/RED + EN 18031, FCC, UKCA, BT SIG declaration, BTK) | US$4 | US$10 | One-off total est. US$20–50k with a pre-certified module |
| Landed cost | US$15 | US$33 | |
| Possible retail price | €39 | €59 | |
| Gross margin after channel (~30–40% retail margin) | thin to moderate | | This is why consumer hardware alone does not support a scalable company |
| EV data cost per vehicle-month via aggregator or OEM | ~US$1 | US$5+ | Depends heavily on contract and polling strategy |
| B2B readiness SaaS (hypothesis) | €3 | €10 | Per device-month. Needs validation |

---

## F. Estimated prototype budget (Phase 1–2, ~90 days)

| Item | Estimate [E] |
| --- | --- |
| Dev boards, LEDs, buzzers, breadboards, 3D prints (3 hub prototypes) | US$150–300 |
| USB-C PD analyzer / power meter for the cable/PD battery-status investigation (e.g. a PD sniffer) | US$100–400 |
| Test phones (used Samsung, Xiaomi, Pixel, Oppo + 2 iPhones, if the team lacks them) | US$600–1,500 |
| Apple Developer + Google Play accounts | ~US$125 first year |
| Patent search support (professional search, limited scope) | US$1,500–5,000 |
| Interview incentives (30 × ~US$25 gift cards) | ~US$750 |
| Small cloud test bill, domain | US$50–150 |
| **Cash total** | **~US$3,300–8,200** |
| Founder time | 2 engineers × 90 days part-time to full-time (not a cash cost, but the main input) |

Phase 3 (EV PoC) adds an aggregator sandbox or a paid tier plus access to 1–3
real vehicles. Budget is decided at Gate 2.

---

## G. First 90-day roadmap

| Weeks | Workstream | Output | Gate evidence |
| --- | --- | --- | --- |
| 1–2 | Discovery | Interview guide. First 15 interviews. Landing page with 3 value propositions (family hub, multi-EV, shift readiness) and split traffic | Interview notes, sign-up conversion per proposition |
| 1–3 | Android app v0 | Kotlin app: battery read, thresholds, local notifications, foreground-service robustness | 7-night test log on 5 OEMs |
| 2–4 | Hub v0 | ESP32-C3 firmware: BLE GATT service, LED ring states, buzzer, secure pairing | Demo video of real hardware with a real phone (no simulation) |
| 3–5 | iOS spike | App Intent + Shortcuts automation test on 2+ iPhones / iOS versions | Written result: works / works with friction / blocked |
| 3–5 | Cable/PD spike | PD sniffer on 6+ phones: do any answer `Get_Battery_Status`? Taper-current "near full" accuracy | Data table. Closes or reopens Product A |
| 4–6 | HA bridge | Hub reads HA battery sensors over MQTT | Works with an iPhone via the HA app |
| 5–8 | Alpha | 10+ households use the Hub for 2 weeks | Retention, qualitative feedback |
| 6–10 | B2B discovery | 10 ops / fleet interviews. Map their device vendors, MDM and charging pain. Ask for LOIs | 5+ qualified leads, at least 1 LOI or paid pilot |
| 6–10 | EV desk study | Aggregator sandbox trial (Enode/Smartcar), Tesla Fleet Telemetry cost model, OCPP SoC availability on partner chargers | Cost per vehicle-month, list of data fields actually returned |
| 8–12 | IP | Professional prior-art search on C.3 items 1–4. Decision on provisional filings | Counsel memo |
| 12–13 | **Gate review** | Updated feasibility, PRD v1, decision on Phase 3/4 | GO / NO-GO by the criteria in H |

---

## H. Critical risks and mitigations (initial risk register)

| # | Risk | L | I | Mitigation |
| --- | --- | --- | --- | --- |
| R1 | Users will not pay. Free OS features and apps are "good enough" | **High** | **High** | Test the value propositions before hardware tooling. Lean B2B if B2C conversion is weak |
| R2 | iOS background limits block a reliable iPhone experience | High | High | App Intent/Shortcuts spike. HA bridge as a fallback. Be honest about iOS limits in marketing |
| R3 | Android OEM power management kills the app | Medium | Medium | Foreground service, OEM-specific guidance screens, test matrix |
| R4 | EV API pricing or terms change (precedent: Tesla 2024) | High | High | Multi-supplier adapters, event streaming instead of polling, per-vehicle pricing passed through to B2B customers |
| R5 | Platform owners (Apple, Google, Samsung) ship a multi-device charging view natively | Medium | High | Focus on cross-ecosystem and industrial, where platform owners will not go |
| R6 | Patent assertion on the multi-device charging UI or remote charging info | Medium | High | FTO from counsel before launch. Design-around options. Rely on old prior art |
| R7 | Hub certification cost and delay (RED/EN 18031, FCC, BT SIG, BTK) | Medium | Medium | Pre-certified module. Do certification only after Gate 2 |
| R8 | Privacy incident (location and charging habits) | Low–Medium | High | Data minimization, EU hosting, DPIA, pen test before beta |
| R9 | Electrical safety (if the adapter is ever pursued) | Low (deferred) | **Very high** | Never in the EV power path. USB adapter only with certified PD silicon and a full safety test |
| R10 | Scope creep across 5 product families | **High** | High | Hard gates in this document. One product family per phase |
| R11 | Huawei / HarmonyOS NEXT and China market access | Medium | Medium | Defer China consumer. Revisit with partners |

### Kill criteria at the day-90 gate (any two trigger NO-GO for hardware)

1. Under 20% of alpha users still use the Hub in week 2.
2. Zero B2B LOIs or paid pilots from 10+ qualified conversations.
3. Landing-page sign-up rate under 2% across all three value propositions.
4. The iOS route is blocked **and** fewer than 30% of target users are
   Android-only.
5. Counsel identifies a blocking patent with no reasonable design-around.

---

## Final recommendation

**CONDITIONAL GO for Phase 1–2 only (software-first validation, ~US$3–8k
cash, 90 days).**

**NO-GO, for now:** Product A (cable) and Product B (adapter) as lead products;
any EV hardware; cloud backend build-out; industrial design or tooling;
certification spend.

**The condition for Phase 3/4** is passing the day-90 gate (section H) with
evidence of willingness to pay, most likely from the B2B readiness segment.
If the evidence only supports the consumer Hub, the honest conclusion is that
CHARGEPULSE is a niche accessory business, not a scalable international
technology company. In that case we should decide on purpose whether that is
still worth doing.

---

## I. Research log (sources consulted for this version)

- Android battery monitoring: https://developer.android.com/training/monitoring-device-state/battery-monitoring
- Home Assistant companion sensors: https://companion.home-assistant.io/docs/core/sensors
- iOS Shortcuts battery automation: https://support.apple.com/en-ae/125148 ; https://www.tomsguide.com/uk/how-to/how-to-set-custom-battery-alerts-on-iPhone
- Battery alarm apps: https://apps.apple.com/app/id1666860343 ; https://github.com/cjh0613/android-battery-alarm ; https://www.guidingtech.com/how-to-get-battery-full-notification-on-android/
- Watt-display cables: https://www.bhphotovideo.com/c/product/1786927-REG/plugable_usbc_meter3_1mf_usb_c_extension_cable_with.html ; https://shop.pimoroni.com/products/usb-c-to-usb-c-cable-w-100w-watt-display-2-meter-black-woven ; https://shop.simon.com/products/digiwatt-usb-c-to-usb-c-digital-led-cable-6ft ; https://www.electrokit.com/en/usb-c-cable-with-power-meter-100w-1.0m
- Smart plug thresholds: https://docs.evcc.io/en/smartswitches/shelly-plug-s.md ; https://us.shelly.com/blogs/documentation/shelly-plus-plug-s-device-smart-control
- OCPP SoC measurand: https://www.ampcontrol.io/ocpp-guide/how-to-send-ocpp-meter-values-with-metervalues-req ; https://greenflux.helpkit.so/assets/3BkLno9apioZfnabcMzTB6/how-to-read---meter-values/3rWxXR1o569ohTD4HBo6Ck ; https://community.openhab.org/t/ocpp-5-2-0-0-6-0-0-0/169925
- ISO 15118-20 scope: https://webstore.iec.ch/publication/26347
- Tesla Fleet API billing: https://developer.tesla.com/docs/fleet-api/billing-and-limits ; https://teslemetry.com/blog/tesla-fleet-api-pay-per-use ; https://teslascope.com/transition
- Smartcar: https://smartcar.com/blog/new-at-smartcar-summer-2023
- Enode: https://enode.com/use-cases/electric-vehicles ; https://enode.com/connect
- Electrify America: https://www.electrifyamerica.com/mobile-faq
- ChargePoint: https://www.chargepoint.com/resources/setting-chargepoint-notifications/
- Zebra: https://devc-downloads.zebra.com/content/dam/zebra_dam/en/fact-sheet/powerprecision-console-fact-sheet-en-us.pdf ; https://techdocs.zebra.com/mx/batterymgr/overview/index.html
- EnerSys: https://www.rermag.com/business-technology/media-gallery/21263735/enersys-wi-iq4-monitors-battery-operating-data ; https://enersys.com/en/products/monitoring-and-fleet-management/data-logger/enersys/truck-iqsuptradesup-smart-battery-dashboard
- EU Data Act: https://www.volvogroup.com/en/tools/data-act.html ; https://streamlex.eu/news/data-act-vehicle-data-guidance-explained/
- EU CRA: https://digital-strategy.ec.europa.eu/en/policies/cra-reporting ; https://www.hoganlovells.com/en/publications/eu-cyber-resilience-act-getting-ready-for-cra-compliance-in-2026
- Patents: https://patents.google.com/patent/US11146086 ; https://patents.justia.com/patent/8704673 ; https://patents.justia.com/patent/7952487 ; https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10951043 ; https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12095294 ; https://data.epo.org/publication-server/rest/v1.2/patents/EP3975379NWA1/document.html ; https://mtec-sc.org/patents/US-11742678-B2 ; https://data.epo.org/publication-server/rest/v1.2/patents/EP3806284NWA1/document.html ; https://patents.google.com/patent/US9867162 ; https://data.epo.org/gpi/EP3005525B1 ; https://patents.google.com/patent/US8552856
