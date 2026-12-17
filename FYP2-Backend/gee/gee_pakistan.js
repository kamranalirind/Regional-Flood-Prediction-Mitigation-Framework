// ===== SETTINGS =====
// Har baar sirf ek GROUP chalayen: 'Punjab', 'North' ya 'Balochistan'
// (Sindh ka CSV aap ke paas pehle se hai)
var GROUP = 'Punjab';
var START_YEAR = 2001;
var END_YEAR = 2021;       // JRC water data Dec 2021 par khatam hota hai
var BUFFER_M = 25000;      // har district ke center ke gird 25 km

// [name, longitude, latitude, group]   (names backend ke Region names se match karte hain)
var ALL = [
  ['Lahore', 74.3436, 31.5497, 'Punjab'],
  ['Faisalabad', 73.135, 31.4504, 'Punjab'],
  ['Multan', 71.5249, 30.1575, 'Punjab'],
  ['Bahawalpur', 71.6836, 29.3956, 'Punjab'],
  ['Rahim Yar Khan', 70.2952, 28.4202, 'Punjab'],
  ['Rajanpur', 70.3301, 29.1044, 'Punjab'],
  ['Dera Ghazi Khan', 70.6348, 30.0561, 'Punjab'],
  ['Muzaffargarh', 71.1933, 30.0703, 'Punjab'],
  ['Layyah', 70.9428, 30.9693, 'Punjab'],
  ['Jhang', 72.3181, 31.2681, 'Punjab'],
  ['Mianwali', 71.537, 32.5839, 'Punjab'],
  ['Sialkot', 74.5229, 32.4945, 'Punjab'],
  ['Peshawar', 71.5249, 34.0151, 'North'],
  ['Nowshera', 71.9747, 34.0153, 'North'],
  ['Swat', 72.36, 34.7717, 'North'],
  ['Dera Ismail Khan', 70.9019, 31.8626, 'North'],
  ['Chitral', 71.7864, 35.8518, 'North'],
  ['Gilgit', 74.308, 35.9208, 'North'],
  ['Skardu', 75.6333, 35.2971, 'North'],
  ['Muzaffarabad', 73.4711, 34.37, 'North'],
  ['Islamabad', 73.0479, 33.6844, 'North'],
  ['Quetta', 66.975, 30.1798, 'Balochistan'],
  ['Jaffarabad', 68.35, 28.38, 'Balochistan'],
  ['Lasbela', 66.6193, 25.8068, 'Balochistan'],
  ['Kech', 63.0544, 26.0012, 'Balochistan'],
  ['Gwadar', 62.3254, 25.1216, 'Balochistan'],
  ['Khuzdar', 66.6167, 27.8, 'Balochistan']
];

var districts = ALL.filter(function (d) { return d[3] === GROUP; });
print('Group:', GROUP, '| districts:', districts.length);

var regions = ee.FeatureCollection(districts.map(function (d) {
  return ee.Feature(ee.Geometry.Point([d[1], d[2]]).buffer(BUFFER_M), {region: d[0]});
}));

// Upper Indus basin (NDSI yahan se, sab regions ke liye same, Sindh wale CSV jaisa)
var snowArea = ee.Geometry.Rectangle([72.0, 34.0, 77.5, 37.2]);

// ===== DATASETS =====
var chirps = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY').select('precipitation');
var era5 = ee.ImageCollection('ECMWF/ERA5_LAND/MONTHLY_AGGR').select('temperature_2m');
var ndviCol = ee.ImageCollection('MODIS/061/MOD13A2').select('NDVI');
var snowCol = ee.ImageCollection('MODIS/061/MOD10A1').select('NDSI_Snow_Cover');
var jrc = ee.ImageCollection('JRC/GSW1_4/MonthlyHistory');
var permanent = ee.Image('JRC/GSW1_4/GlobalSurfaceWater')
  .select('occurrence').unmask(0).gte(75);   // permanent paani (dariya/jheel)

var base = ee.Date.fromYMD(START_YEAR, 1, 1);
var nMonths = (END_YEAR - START_YEAR + 1) * 12;
var months = ee.List.sequence(0, nMonths - 1);
var mean = ee.Reducer.mean();

var scaled = function (v, mult, add) {
  return ee.Algorithms.If(v, ee.Number(v).multiply(mult).add(add), null);
};

// NDSI: har mahine ek baar (sab districts ke liye same)
var ndsiList = months.map(function (i) {
  var s = base.advance(i, 'month');
  var img = snowCol.filterDate(s, s.advance(1, 'month')).mean();
  var v = img.reduceRegion({
    reducer: mean, geometry: snowArea, scale: 5000,
    maxPixels: 1e10, bestEffort: true
  }).get('NDSI_Snow_Cover');
  return ee.Number(ee.Algorithms.If(v, v, 0)).divide(100);
});

// ===== MAIN TABLE =====
var rows = ee.FeatureCollection(
  regions.toList(regions.size()).map(function (r) {
    r = ee.Feature(r);
    var geom = r.geometry();
    return months.map(function (i) {
      i = ee.Number(i);
      var s = base.advance(i, 'month');
      var e = s.advance(1, 'month');

      var p = chirps.filterDate(s, e).sum().reduceRegion({
        reducer: mean, geometry: geom, scale: 5566, maxPixels: 1e9}).get('precipitation');
      var t = era5.filterDate(s, e).mean().reduceRegion({
        reducer: mean, geometry: geom, scale: 11132, maxPixels: 1e9}).get('temperature_2m');
      var n = ndviCol.filterDate(s, e).mean().reduceRegion({
        reducer: mean, geometry: geom, scale: 1000, maxPixels: 1e9}).get('NDVI');

      // flood proxy: temporary paani (permanent nikal kar), sirf valid pixels par
      var w = ee.Image(jrc.filterDate(s, e).first()).select('water');
      var valid = w.gt(0);
      var flooded = w.eq(2).and(permanent.not()).updateMask(valid).rename('flood');
      var f = flooded.addBands(valid.rename('valid')).reduceRegion({
        reducer: mean, geometry: geom, scale: 100, maxPixels: 1e9, tileScale: 4});

      return ee.Feature(null, {
        region: r.get('region'),
        date: s.format('YYYY-MM-dd'),
        precipitation: p,
        temperature: scaled(t, 1, -273.15),
        ndvi: scaled(n, 0.0001, 0),
        ndsi: ndsiList.get(i),
        floodPct: scaled(f.get('flood'), 100, 0),
        validFrac: f.get('valid')
      });
    });
  }).flatten()
);

Export.table.toDrive({
  collection: rows,
  description: 'flood_monthly_' + GROUP,
  fileNamePrefix: 'flood_monthly_' + GROUP,
  fileFormat: 'CSV',
  selectors: ['region', 'date', 'precipitation', 'temperature',
              'ndvi', 'ndsi', 'floodPct', 'validFrac']
});
