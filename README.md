# Ascend World Academy website

Static site for Ascend World Academy (Lacombe, Alberta). Programs: Ascend Basketball, Ascend Volleyball, Ascend Soccer.

- `index.html`: home page (selected design: Game Night look with program cards and athlete report card)
- `assets/site.css`: styles
- `assets/`: logo and photographs

Text highlighted in yellow on the page still needs confirmation from the academy.

## Writing conventions
- Tagline: Trust The Ascent
- Serial comma, Canadian spelling, no dashes, no contractions, no idioms
- Reuse the founder's original sentences where they meet these rules

## Events
- `schedule.html` and the "Next up" bar on the home page read the events list.
- The list is `data/events.csv` until a published Google Sheet address is entered in `assets/config.js`.
- Columns: Program, Event, Start date, End date, Time, Ages, Location, Cost, Status, Register link, Notes.
- Status is Open, Closed, or Coming soon. An event moves to Past events once its last day has passed (Alberta time).
- An event without a start date is listed under "Dates to be announced".
