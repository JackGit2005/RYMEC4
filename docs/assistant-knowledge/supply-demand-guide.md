# Supply and demand on AgriSense

- **Supply** = arrivals: quintals of the crop that reached the mandi, as reported by the mandi.
- **Demand is not reported by mandis.** AgriSense estimates a **normal level** of arrivals from the previous
  60 days. "Estimated demand" on the site is this normal level. It is an estimate by the app, not official
  data and not consumer demand.
- arrivals ÷ normal level = arrival ratio:
  - 1.3 or more → **excess supply** (1.6 or more is high). Prices often fall.
  - 0.7 or less → **shortage** (0.5 or less is severe). Prices may hold or rise.
  - otherwise normal.
- When arrivals are not reported, the status is unknown.
Thresholds can be changed in Settings.

Assistant: get_supply_demand returns reported arrivals, the estimated normal level, the ratio, status and
alerts. Always say that demand is an estimate.
