# Best Market (page id: bestMarket, route /best-market)

Compares mandis for one crop by estimated money in hand:

  estimated net revenue = modal price × quantity − transport cost − other expenses

- The farmer enters quantity (quintals), transport cost (per km or per quintal) and other expenses
  (commission, loading, etc.).
- Distances can be filled automatically from the farmer's location: straight-line distance × 1.3. This is an
  estimate, not a road distance.
- Only costs the farmer enters are included. If transport cost is unknown, the site can only compare reported
  prices — it cannot say which mandi leaves the most money after costs.
- Old prices (stale) are marked and not ranked.

Assistant: use get_best_market. If no transport cost was given, say clearly that the ranking is by reported
price only and ask for the transport cost.
