// Faqja e hartës për Android (MapLibre GL me hartat e Esri), e hapur brenda një WebView nga
// src/components/HartaBaze.android.tsx. Aplikacioni e drejton me window.harta.*
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";

export const FAQJA_E_HARTES = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css" integrity="sha384-MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V" crossorigin="anonymous">
<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js" integrity="sha384-SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj" crossorigin="anonymous"></script>
<style>
html,body,#harta{margin:0;height:100%;background:transparent}
.une{width:16px;height:16px;border-radius:50%;background:#1F6FEB;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.45)}
.gjilpera{width:36px;height:46px}
.burimi{position:absolute;left:6px;bottom:4px;font:600 9px sans-serif;color:#fff;text-shadow:0 0 3px #000;pointer-events:none}
</style>
</head>
<body>
<div id="harta"></div><div class="burimi">Esri, Maxar, Earthstar Geographics</div>
<script>
(function () {
  var raster = function (s) {
    return { type: "raster", tileSize: 256, maxzoom: 18, tiles: ["${ESRI}/" + s + "/MapServer/tile/{z}/{y}/{x}"] };
  };
  var shtresa = function (id) { return { id: id, type: "raster", source: id }; };
  var m = new maplibregl.Map({
    container: "harta", attributionControl: false, center: [20.8705625, 42.8874375], zoom: 15, maxZoom: 20,
    style: {
      version: 8,
      sources: {
        rruget: raster("World_Street_Map"),
        satelit: raster("World_Imagery"),
        emratRruget: raster("Reference/World_Transportation"),
        emratVendet: raster("Reference/World_Boundaries_and_Places")
      },
      layers: ["rruget", "satelit", "emratRruget", "emratVendet"].map(shtresa)
    }
  });
  var dergo = function (x) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(x)); };
  var ll = function (p) { return [p.longitude, p.latitude]; };
  var hapesira = { top: 0, right: 0, bottom: 0, left: 0 }, une = null, gjilpera = null, vijat = {}, nr = 0;

  // Zona ruan gjerësinë gjeografike, si react-native-maps.
  window.harta = {
    kamera: function (k, koha) {
      m.easeTo({ center: ll(k.center), bearing: k.heading || 0, pitch: k.pitch || 0,
        zoom: k.zoom || m.getZoom(), padding: hapesira, duration: koha });
    },
    zona: function (z, koha) {
      m.setPadding({ top: 0, right: 0, bottom: 0, left: 0 });
      m.fitBounds([[z.longitude - z.longitudeDelta / 2, z.latitude - z.latitudeDelta / 2],
        [z.longitude + z.longitudeDelta / 2, z.latitude + z.latitudeDelta / 2]], { duration: koha });
    },
    perfshi: function (pikat, kufijte, meLevizje) {
      if (!pikat.length) return;
      var b = new maplibregl.LngLatBounds();
      pikat.forEach(function (p) { b.extend(ll(p)); });
      m.setPadding({ top: 0, right: 0, bottom: 0, left: 0 });
      m.fitBounds(b, { padding: kufijte || 40, bearing: 0, pitch: 0, maxZoom: 18, duration: meLevizje ? 500 : 0 });
    },
    lloji: function (l) {
      ["satelit", "emratRruget", "emratVendet"].forEach(function (id) {
        m.setLayoutProperty(id, "visibility", l === "hybrid" ? "visible" : "none");
      });
    },
    hapesira: function (h) { hapesira = h; },
    une: function (p) {
      if (!une) {
        var e = document.createElement("div"); e.className = "une";
        une = new maplibregl.Marker({ element: e }).setLngLat(ll(p)).addTo(m);
      } else une.setLngLat(ll(p));
    },
    gjilpera: function (p, ngjyra) {
      if (gjilpera) gjilpera.remove();
      var e = document.createElement("div"); e.className = "gjilpera";
      e.innerHTML = '<svg width="36" height="46" viewBox="0 0 36 46"><path d="M18 45C18 45 34 28 34 17.5A16 16 0 1 0 2 17.5C2 28 18 45 18 45Z" stroke="#fff" stroke-width="3"/><circle cx="18" cy="17.5" r="6" fill="#fff"/></svg>';
      e.querySelector("path").setAttribute("fill", ngjyra);
      gjilpera = new maplibregl.Marker({ element: e, anchor: "bottom" }).setLngLat(ll(p)).addTo(m);
    },
    vija: function (celesi, pikat, ngjyra, trashesia, vizat) {
      var te = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pikat.map(ll) } };
      var id = vijat[celesi];
      if (!id) {
        id = vijat[celesi] = "vija" + (++nr);
        m.addSource(id, { type: "geojson", data: te });
        m.addLayer({ id: id, type: "line", source: id, layout: { "line-cap": "round", "line-join": "round" } });
      } else m.getSource(id).setData(te);
      m.setPaintProperty(id, "line-color", ngjyra);
      m.setPaintProperty(id, "line-width", trashesia);
      m.setPaintProperty(id, "line-dasharray",
        vizat ? vizat.map(function (v) { return v / trashesia; }) : undefined);
    },
    hiqVijen: function (celesi) {
      var id = vijat[celesi];
      if (!id) return;
      delete vijat[celesi];
      m.removeLayer(id); m.removeSource(id);
    }
  };
  m.on("moveend", function (e) {
    var b = m.getBounds(), c = m.getCenter();
    dergo({ lloji: "zona", isGesture: !!e.originalEvent, zona: { latitude: c.lat, longitude: c.lng,
      latitudeDelta: b.getNorth() - b.getSouth(), longitudeDelta: b.getEast() - b.getWest() } });
  });
  // "style.load" nuk pret pllakat e hartës: punon edhe me internet të ngadaltë.
  m.once("style.load", function () { dergo({ lloji: "gati" }); });
})();
</script>
</body>
</html>`;
