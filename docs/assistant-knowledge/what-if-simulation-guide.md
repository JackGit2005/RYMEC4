# What-if Simulation (page id: simulation, route /what-if)

Shows how a mandi's price might move if arrivals rise or fall by a percentage.

- Uses how that mandi's price reacted to changes in arrivals in the past (price flexibility). With too little
  history a default assumption is used, and the page says so.
- Choose crop and mandi, move the arrivals slider (for example +20%), and read the new estimated price and
  money for your quantity.
- Results are **simulated**. They are not forecasts and not recorded prices. Stored records are never changed.
- Only a change in **arrivals** can be simulated. A change in demand cannot.

Assistant: run_market_simulation(crop, market, arrival_change_pct). If the farmer asks about a demand
change, explain that it is not supported.
