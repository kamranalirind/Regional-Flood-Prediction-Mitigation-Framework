# Regional Flood Prediction and Mitigation Framework

A decision-support prototype that estimates monthly flood risk for 37 districts and cities across Pakistan.
It combines satellite-derived indicators (precipitation, temperature, NDVI, NDSI) from Google Earth Engine
with four machine-learning regression models, and presents the results in a web dashboard.

> Research and decision-support prototype. It is **not** an official flood warning service.

## Architecture

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Recharts, Leaflet (OpenStreetMap tiles) |
| Backend | Node.js, Express.js, JWT authentication, role-based access |
| Database | MongoDB Atlas (Mongoose) |
| Machine learning | Python, scikit-learn, pandas, NumPy (run by the backend as a child process) |
| Data source | Google Earth Engine (CHIRPS, ERA5-Land, MODIS NDVI / NDSI, JRC Global Surface Water) |

Roles: **admin** (everything, including model training), **researcher** (predictions and alerts),
**viewer** (read-only). Everybody who registers becomes a researcher; change a role with `npm run set-role`.

Main pages: Dashboard, Flood Prediction (what-if prediction and seasonal risk outlook), Impact Analysis,
Regional Map and Alert Center (scan, resolve, clear, export).

## Prerequisites

- Node.js 18 or newer
- Python 3.9 or newer
- A MongoDB Atlas cluster (network access must allow your IP)
- Internet access (the map loads OpenStreetMap tiles)

## Backend setup

```bash
cd FYP2-Backend
npm install
pip install -r ml/requirements.txt
```

Create a `.env` file (never commit it):

```
PORT=5000
MONGO_URI=<your MongoDB connection string, with a database name>
JWT_SECRET=<a long random string>
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=<the e-mail you will register with, it becomes the administrator>
PYTHON_PATH=python
# Optional. By default the tests use the database name of MONGO_URI plus "_test":
# MONGO_URI_TEST=<a SEPARATE database whose name ends with _test>
```

### Load the data and train the models

```bash
npm run seed:pk                                   # creates the 37 regions (and makes ADMIN_EMAIL an admin if registered)
npm run import:csv -- data/<file>.csv real-v1 GEE # run once per GEE export file
npm run train                                     # trains 4 models, stores metrics, selects the best model
```

`import:csv` removes low-quality (cloudy) rows and rescales the flood label over the whole database, so the
files of different provinces end up on the same 0 to 100 scale.

### Run

```bash
npm run dev      # development (nodemon), http://localhost:5000
npm start        # plain node
```

Register an account in the web app, put its e-mail in `ADMIN_EMAIL` and run `npm run seed:pk` again to make it admin.

## Frontend setup

```bash
cd frontend
npm install
```

Create `.env`:

```
VITE_API_URL=http://localhost:5000
```

```bash
npm run dev      # http://localhost:3000
```

## Useful scripts

| Command | Purpose |
|---|---|
| `npm run check:month -- 2010-08` | Shows observed vs. model values for one month and the distribution of the risk index (helps to choose alert thresholds) |
| `npm run test:api` | Runs 41 automated API test cases against a separate `_test` database (your real data is not touched) |
| `npm run set-role -- user@example.com admin` | Changes the role of a registered user (`admin`, `researcher` or `viewer`) |
| `npm run train` | Re-trains the four models on the data in the database |

## Data pipeline (Google Earth Engine)

`gee/gee_pakistan.js` exports monthly values (2001 to 2021) for each group of districts to CSV (run it once per group in the
Earth Engine Code Editor). For every district a 25 km buffer around the district centre is used:

- precipitation: CHIRPS daily, summed per month
- temperature: ERA5-Land monthly, converted to degrees Celsius
- NDVI: MODIS MOD13A2; NDSI: MODIS MOD10A1 (upper Indus basin)
- flood label: share of temporary surface water (JRC Global Surface Water, permanent water removed), rescaled to a 0 to 100 index

## Project structure

```
FYP2-Backend/
  app.js, server.js        Express app and entry point
  config/                  database connection
  controllers/, routes/    REST API
  middleware/              authentication, validation, error handling
  models/                  Mongoose models
  services/                ML integration, risk calculation, alerts
  seed/, gee/              regions, CSV importer, Earth Engine script
  ml/                      train.py, predict.py, requirements.txt
  scripts/                 train.js, checkMonth.js
  tests/                   api.test.js
```

## Known limitations

- The flood label is a satellite-based proxy (surface-water extent), not an official flood record. It is weaker in mountain areas.
- The JRC water data ends in December 2021, so the 2022 floods are not in the data set.
- The four indicators do not include upstream river discharge, so the models tend to underestimate extreme flood months.
- The risk index is relative to the worst month in the data set; it is not a calibrated probability.
- Districts are represented by a 25 km circle around the district centre, not by the official district boundary.
- The system works on historical monthly data; live satellite feeds are future work.
- The "seasonal risk outlook" applies the model to the typical (average, wet and dry) conditions of a calendar month. It is not a weather forecast.
