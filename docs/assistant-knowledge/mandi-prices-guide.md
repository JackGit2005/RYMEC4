# Mandi Prices (page id: mandiPrices, route /mandi-prices)

Shows the latest reported prices of one crop in every mandi of the chosen area.

Columns: mandi, district, state, variety, date, **min price**, **max price**, **modal price** (the price at
which most of the crop was sold), arrivals (quintals) when reported.

Filters: Crop, State, District, Mandi, Variety, and Date ("prices on or before this date").
Extras: a chart comparing states, price history for selected mandis, and a net-return comparison
(select up to a few mandis).

Unusual prices: a modal price more than 10 times higher or lower than that day's median across mandis is
marked "unusual" and left out of averages. Tell the farmer to check such prices at the source.

Assistant actions: select_crop, select_state, select_district, select_market, set_date_range (sets the date
filter), show_price_chart (opens this page with the mandi's price chart).
