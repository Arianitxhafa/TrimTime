// Faqja e hartës (MapLibre GL), e hapur brenda një WebView nga src/components/HartaBaze.tsx, njësoj në
// iOS dhe Android. Aplikacioni e drejton me window.harta.*
//
// Mitrovica me rrethinë vjen nga paketa e ruajtur në aplikacion (src/lib/paketaEHartes.ts), pa internet.
// Jashtë saj harta vjen nga OpenFreeMap (pa çelës dhe pa pagesë). Ngjyroset këtu: e çelët me rrugë
// kryesore të verdha dhe ndërtesa 3D, ose e errët sipas temës. Sateliti është i Esri. Pa paketën dhe pa
// OpenFreeMap, hapet harta e rrugëve e Esri.
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
const OFM = "https://tiles.openfreemap.org";
const MAPLIBRE = "https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl";

export const faqjaEHartes = (eErret: boolean, paketa: string | null, anglisht = false) => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
html,body,#harta{margin:0;height:100%;background:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.une{width:16px;height:16px;border-radius:50%;background:#1A73E8;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.45)}
.shigjeta{width:46px;height:46px}
.gjilpera{width:40px;height:51px}
.burimi{position:absolute;left:6px;bottom:4px;font:600 9px sans-serif;padding:2px 5px;border-radius:6px;color:#3C4043;background:rgba(255,255,255,.75);pointer-events:none}
.burimi.erret{color:#fff;background:rgba(0,0,0,.55)}
</style>
</head>
<body>
<div id="harta"></div><div class="burimi" id="burimi"></div>
<script type="text/plain" id="paketa">${paketa ?? ""}</script>
<script>
(function () {
  var NGJYRAT = {
    celet: { sfondi: "#F5F6F7", uji: "#8FD9EE", parku: "#CDEFD5", zona: "#EEF0F5", ndertesa: "#E6E8EC", kufiri: "#D5D9E0",
      n3d: "#D9DDE4", rruga: "#FFFFFF", anaERruges: "#BECAD8", kryesore: "#FBD977", anaKryesore: "#E9B949",
      hekurudha: "#C4C7CC", emri: "#4A5568", halo: "#FFFFFF" },
    erret: { sfondi: "#1D2430", uji: "#0F3B52", parku: "#1E3B33", zona: "#232B38", ndertesa: "#28303D", kufiri: "#323C4B",
      n3d: "#36414F", rruga: "#3D495A", anaERruges: "#2A3341", kryesore: "#8A7440", anaKryesore: "#54482C",
      hekurudha: "#465264", emri: "#C5CEDA", halo: "#1D2430" },
    satelit: { emri: "#FFFFFF", halo: "rgba(0,0,0,.75)" }
  };
  var HIQEN = /natural_earth|area_pattern|hatching|transit_rail/;
  var tema = "${eErret ? "erret" : "celet"}", lloji = "standard", rezerve = false, m = null, shtresat = [];

  var dergo = function (x) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(x)); };
  var ll = function (p) { return [p.longitude, p.latitude]; };
  var hapesira = { top: 0, right: 0, bottom: 0, left: 0 }, une = null, uneLloji = "", gjilpera = null, vijat = {}, nr = 0;

  // Ngjyrat e një shtrese për temën dhe llojin e tanishëm.
  function pamja(l) {
    var c = NGJYRAT[lloji === "hybrid" ? "satelit" : tema], p = {}, i = l.id;
    if (l.type === "symbol") {
      if (l.layout && l.layout["text-field"] && i.indexOf("shield") < 0) {
        p["text-color"] = c.emri; p["text-halo-color"] = c.halo; p["text-halo-width"] = 1.4;
      }
    } else if (lloji === "hybrid") return p;
    else if (i === "background") p["background-color"] = c.sfondi;
    else if (l.type === "fill-extrusion") { p["fill-extrusion-color"] = c.n3d; p["fill-extrusion-opacity"] = 0.85; }
    else if (l.type === "fill") {
      if (i === "water") p["fill-color"] = c.uji;
      else if (/^park$|wood|grass|pitch|track|cemetery/.test(i)) p["fill-color"] = c.parku;
      else if (i === "building") { p["fill-color"] = c.ndertesa; p["fill-outline-color"] = c.kufiri; }
      else if (i === "landuse_residential") p["fill-color"] = c.sfondi;
      else p["fill-color"] = c.zona;
    } else if (l.type === "line") {
      if (/waterway/.test(i)) p["line-color"] = c.uji;
      else if (/casing/.test(i)) p["line-color"] = /motorway|trunk/.test(i) ? c.anaKryesore : c.anaERruges;
      else if (/motorway|trunk/.test(i)) p["line-color"] = c.kryesore;
      else if (/rail/.test(i)) p["line-color"] = c.hekurudha;
      else if (/^(road|bridge|tunnel)_/.test(i)) p["line-color"] = c.rruga;
      else if (i === "park_outline") p["line-opacity"] = 0;
    }
    return p;
  }
  function eDukshme(l) {
    if (rezerve) return l.id === "rruget" || lloji === "hybrid";
    if (l.id === "satelit") return lloji === "hybrid";
    return lloji !== "hybrid" || l.type === "symbol";
  }
  function ngjyros() {
    shtresat.forEach(function (l) {
      m.setLayoutProperty(l.id, "visibility", eDukshme(l) ? "visible" : "none");
      if (rezerve || l.id === "satelit") return;
      var p = pamja(l);
      for (var k in p) m.setPaintProperty(l.id, k, p[k]);
    });
    burimi();
  }
  function burimi() {
    var e = document.getElementById("burimi"), esri = lloji === "hybrid" ? "Esri, Maxar, Earthstar Geographics" : "";
    e.textContent = rezerve ? (esri || "Esri, OpenStreetMap contributors")
      : (esri ? esri + " \\u00b7 " : "") + "OpenFreeMap \\u00a9 OpenMapTiles \\u00a9 OpenStreetMap";
    e.className = "burimi" + (lloji === "hybrid" || tema === "erret" ? " erret" : "");
    e.style.bottom = (hapesira.bottom + 28) + "px";
  }

  var raster = function (s) {
    return { type: "raster", tileSize: 256, maxzoom: 18, tiles: ["${ESRI}/" + s + "/MapServer/tile/{z}/{y}/{x}"] };
  };
  function stiliRezerve() {
    rezerve = true;
    return { version: 8, sources: { rruget: raster("World_Street_Map"), satelit: raster("World_Imagery"),
        emratRruget: raster("Reference/World_Transportation"), emratVendet: raster("Reference/World_Boundaries_and_Places") },
      layers: ["rruget", "satelit", "emratRruget", "emratVendet"].map(function (id) { return { id: id, type: "raster", source: id }; }) };
  }
  function stiliKryesor(s) {
    s.layers = s.layers.filter(function (l) { return !HIQEN.test(l.id); });
    delete s.sources.ne2_shaded;
    s.layers.forEach(function (l) {
      l.paint = l.paint || {};
      if (l.type === "fill") delete l.paint["fill-pattern"];
      // Emrat në gjuhën e aplikacionit: "Mitrovica e Veriut" ose "North Mitrovica".
      if (l.layout && JSON.stringify(l.layout["text-field"] || "").indexOf("name_en") >= 0)
        l.layout["text-field"] = ["coalesce", ["get", "${anglisht ? "name:en" : "name:sq"}"], ["get", "name:sq"], ["get", "name:latin"], ["get", "name"]];
      var p = pamja(l);
      for (var k in p) l.paint[k] = p[k];
    });
    s.sources.satelit = raster("World_Imagery");
    s.layers.splice(1, 0, { id: "satelit", type: "raster", source: "satelit", layout: { visibility: "none" } });
    return s;
  }
  // Rruga vizatohet nën emrat e vendeve; ato me "rendi" më të madh mbi të tjerat.
  function rendit() {
    var emrat = null;
    // Emri i parë pas shtresës së fundit të rrugëve dhe ndërtesave, që asnjë urë të mos e mbulojë vijën.
    for (var i = shtresat.length - 1; !rezerve && i >= 0 && shtresat[i].type === "symbol"; i--) emrat = shtresat[i];
    Object.keys(vijat).map(function (k) { return vijat[k]; })
      .sort(function (a, b) { return a.rendi - b.rendi || a.nr - b.nr; })
      .forEach(function (v) { m.moveLayer(v.id, emrat ? emrat.id : undefined); });
  }

  function nis(stili) {
    m = new maplibregl.Map({ container: "harta", attributionControl: false, center: [20.8706086, 42.8874874],
      zoom: 15, maxZoom: 20, style: stili });
    shtresat = stili.layers;
    window.harta = {
      kamera: function (k, koha) {
        m.easeTo({ center: ll(k.center), bearing: k.heading || 0, pitch: k.pitch || 0,
          zoom: k.zoom || m.getZoom(), padding: hapesira, duration: koha });
      },
      // Vetëm drejtimi (0 = veriu lart) ose pjerrësia (3D); vendi dhe zmadhimi mbeten.
      rrotullo: function (k, koha) {
        m.easeTo({ bearing: k.heading === undefined ? m.getBearing() : k.heading,
          pitch: k.pitch === undefined ? m.getPitch() : k.pitch, duration: koha });
      },
      // Zona ruan gjerësinë gjeografike.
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
      lloji: function (l) { if (l !== lloji) { lloji = l; ngjyros(); } },
      tema: function (te) { if (te !== tema) { tema = te; ngjyros(); } },
      hapesira: function (h) { hapesira = h; burimi(); },
      // Pika e kaltër; gjatë navigimit shigjetë që tregon drejtimin.
      une: function (p, drejtimi) {
        var l = drejtimi === null || drejtimi === undefined ? "une" : "shigjeta";
        if (!une || uneLloji !== l) {
          if (une) une.remove();
          var e = document.createElement("div"); e.className = uneLloji = l;
          if (l === "shigjeta") e.innerHTML = '<svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="#fff" stroke="rgba(0,0,0,.18)"/><path d="M23 8L35 36L23 30L11 36Z" fill="#1A73E8"/></svg>';
          une = new maplibregl.Marker({ element: e, rotationAlignment: "map", pitchAlignment: "map" }).setLngLat(ll(p)).addTo(m);
        } else une.setLngLat(ll(p));
        une.setRotation(drejtimi || 0);
      },
      gjilpera: function (p, ngjyra) {
        if (gjilpera) gjilpera.remove();
        var e = document.createElement("div"); e.className = "gjilpera";
        e.innerHTML = '<svg width="40" height="51" viewBox="0 0 36 46"><path d="M18 45C18 45 34 28 34 17.5A16 16 0 1 0 2 17.5C2 28 18 45 18 45Z" stroke="#fff" stroke-width="2"/><g transform="translate(9.6 9) scale(.7)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></g></svg>';
        e.querySelector("path").setAttribute("fill", ngjyra);
        e.addEventListener("click", function (n) { n.stopPropagation(); dergo({ lloji: "prekje", celesi: "gjilpera" }); });
        gjilpera = new maplibregl.Marker({ element: e, anchor: "bottom" }).setLngLat(ll(p)).addTo(m);
      },
      vija: function (celesi, pikat, ngjyra, trashesia, vizat, rendi, prekshme) {
        var te = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pikat.map(ll) } };
        var v = vijat[celesi];
        if (!v) {
          nr++;
          v = vijat[celesi] = { id: "vija" + nr, nr: nr };
          m.addSource(v.id, { type: "geojson", data: te });
          m.addLayer({ id: v.id, type: "line", source: v.id, layout: { "line-cap": "round", "line-join": "round" } });
        } else m.getSource(v.id).setData(te);
        v.rendi = rendi; v.prekshme = prekshme;
        m.setPaintProperty(v.id, "line-color", ngjyra);
        m.setPaintProperty(v.id, "line-width", trashesia);
        m.setPaintProperty(v.id, "line-dasharray",
          vizat ? vizat.map(function (x) { return x / trashesia; }) : undefined);
        rendit();
      },
      hiqVijen: function (celesi) {
        var v = vijat[celesi];
        if (!v) return;
        delete vijat[celesi];
        m.removeLayer(v.id); m.removeSource(v.id);
      }
    };
    burimi();
    m.on("moveend", function (e) {
      var b = m.getBounds(), c = m.getCenter();
      dergo({ lloji: "zona", isGesture: !!e.originalEvent, drejtimi: m.getBearing(), pjerresia: m.getPitch(), zona: { latitude: c.lat, longitude: c.lng,
        latitudeDelta: b.getNorth() - b.getSouth(), longitudeDelta: b.getEast() - b.getWest() } });
    });
    m.on("click", function (e) {
      var tePrekshme = Object.keys(vijat).filter(function (k) { return vijat[k].prekshme; });
      if (!tePrekshme.length) return;
      var x = e.point.x, y = e.point.y;
      var f = m.queryRenderedFeatures([[x - 14, y - 14], [x + 14, y + 14]],
        { layers: tePrekshme.map(function (k) { return vijat[k].id; }) })[0];
      if (f) dergo({ lloji: "prekje", celesi: tePrekshme.filter(function (k) { return vijat[k].id === f.layer.id; })[0] });
    });
    // "style.load" nuk pret pllakat e hartës: punon edhe me internet të ngadaltë.
    m.once("style.load", function () { dergo({ lloji: "gati" }); });
  }

  function merr(adresa, sinjali) {
    return fetch(adresa, { signal: sinjali }).then(function (r) { if (!r.ok) throw new Error(r.status); return r; });
  }
  function shto(lloji, vetite) {
    return new Promise(function (po, jo) {
      var e = document.createElement(lloji);
      for (var k in vetite) e[k] = vetite[k];
      e.onload = po; e.onerror = jo;
      document.head.appendChild(e);
    });
  }

  // Hap paketën e ruajtur; kthen funksionin që jep një skedar sipas emrit.
  function hapPaketen() {
    var e = document.getElementById("paketa"), b64 = e.textContent;
    e.remove();
    if (!b64 || !window.DecompressionStream) return Promise.reject(new Error("pa paketë"));
    var s = atob(b64), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer().then(function (h) {
      var n = new DataView(h).getUint32(0, true), indeksi = JSON.parse(new TextDecoder().decode(new Uint8Array(h, 4, n)));
      return function (emri) {
        var v = indeksi[emri];
        return v && h.slice(4 + n + v[0], 4 + n + v[0] + v[1]);
      };
    });
  }

  // Adresat "paketa://" lexohen nga aplikacioni; ç'mungon aty (qytetet e tjera) kërkohet te OpenFreeMap.
  var adresaEPllakave = null;
  function pllakaNgaInterneti(emri, sinjali) {
    adresaEPllakave = adresaEPllakave || merr("${OFM}/planet").then(function (r) { return r.json(); })
      .then(function (j) { return j.tiles[0]; });
    adresaEPllakave.catch(function () { adresaEPllakave = null; });
    var p = emri.split("/");
    return adresaEPllakave.then(function (a) {
      return merr(a.replace("{z}", p[1]).replace("{x}", p[2]).replace("{y}", p[3]), sinjali);
    });
  }
  function stiliNgaPaketa(skedari) {
    var teksti = function (emri) { return new TextDecoder().decode(skedari(emri)); };
    shto("style", { textContent: teksti("maplibre.css") });
    shto("script", { textContent: teksti("maplibre.js") });
    maplibregl.addProtocol("paketa", function (kerkesa, ndalimi) {
      var emri = decodeURIComponent(kerkesa.url.slice(9)), d = skedari(emri);
      if (d) return Promise.resolve({ data: kerkesa.type === "json" ? JSON.parse(new TextDecoder().decode(d)) : d });
      return (emri.indexOf("pllakat/") === 0 ? pllakaNgaInterneti(emri, ndalimi.signal)
        : merr("${OFM}/fonts/" + encodeURI(emri.slice(9)) + ".pbf", ndalimi.signal))
        .then(function (r) { return r.arrayBuffer(); }).then(function (a) { return { data: a }; });
    });
    var s = JSON.parse(teksti("stili"));
    s.sources.openmaptiles = { type: "vector", tiles: ["paketa://pllakat/{z}/{x}/{y}"], maxzoom: 14 };
    s.glyphs = "paketa://shkronjat/{fontstack}/{range}";
    s.sprite = "paketa://ikonat";
    return stiliKryesor(s);
  }
  function stiliNgaInterneti() {
    var ndalimi = new AbortController(), ora = setTimeout(function () { ndalimi.abort(); }, 6000);
    shto("link", { rel: "stylesheet", crossOrigin: "anonymous", href: "${MAPLIBRE}.css",
      integrity: "sha384-MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V" }).catch(function () {});
    var maplibre = window.maplibregl ? null : shto("script", { crossOrigin: "anonymous", src: "${MAPLIBRE}.js",
      integrity: "sha384-SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj" });
    var stili = merr("${OFM}/styles/liberty", ndalimi.signal).then(function (r) { return r.json(); })
      .then(stiliKryesor).catch(stiliRezerve).then(function (s) { clearTimeout(ora); return s; });
    return Promise.all([stili, maplibre]).then(function (x) { return x[0]; });
  }
  hapPaketen().then(stiliNgaPaketa).catch(stiliNgaInterneti).then(nis);
})();
</script>
</body>
</html>`;
