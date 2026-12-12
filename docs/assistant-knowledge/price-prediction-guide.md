# Price Prediction (page id: pricePrediction, route /price-prediction)

Forecasts the modal price of one crop in one mandi for the next 7 days, with a likely range (lower–upper).

- Needs enough continuous daily history for that mandi (about 45 days by default). Without it, the page says
  there is not enough history; press "Load past prices" on Data Management or on the page to fetch history
  from data.gov.in.
- Several methods are tested on past data (naive "repeat last price", seasonal naive, moving average, ARIMA,
  random forest). The method with the smallest error on past data is used.
- Accuracy on past data is shown as MAE (average error in rupees) and MAPE (average error in %), and whether
  the method beat simply repeating the last price.
- A forecast is an estimate. It is never a guaranteed selling price.

Assistant: get_price_forecast needs a mandi. If none is given it returns candidate mandis — ask the farmer
which one. show_forecast opens this page for the crop (and mandi).
