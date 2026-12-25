// Llogaritjet e navigimit brenda aplikacionit: ku ndodhet klienti përgjatë rrugës, cili është hapi
// tjetër, sa mbetet deri te Studio dhe a ka dalë nga rruga. Funksione të pastra, pa React.

export type Pike = { latitude: number; longitude: number };

const RREZJA_E_TOKES_M = 6_371_000;
const SHKALLA = Math.PI / 180;

// Distanca në metra mes dy pikave (haversine).
export function distanca(a: Pike, b: Pike): number {
  const dLat = (b.latitude - a.latitude) * SHKALLA;
  const dLng = (b.longitude - a.longitude) * SHKALLA;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * SHKALLA) *
      Math.cos(b.latitude * SHKALLA) *
      Math.sin(dLng / 2) ** 2;
  return 2 * RREZJA_E_TOKES_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Projeksioni i pikës p mbi segmentin a→b, në një plan lokal (mjafton për distanca të shkurtra).
// Kthen distancën deri te segmenti dhe sa larg nga a bie projeksioni (0…1).
function mbiSegment(
  p: Pike,
  a: Pike,
  b: Pike,
): { distanca_m: number; pjesa: number } {
  const kx = Math.cos(a.latitude * SHKALLA) * SHKALLA * RREZJA_E_TOKES_M;
  const ky = SHKALLA * RREZJA_E_TOKES_M;
  const bx = (b.longitude - a.longitude) * kx;
  const by = (b.latitude - a.latitude) * ky;
  const px = (p.longitude - a.longitude) * kx;
  const py = (p.latitude - a.latitude) * ky;
  const gjatesia2 = bx * bx + by * by;
  const pjesa =
    gjatesia2 === 0
      ? 0
      : Math.max(0, Math.min(1, (px * bx + py * by) / gjatesia2));
  const dx = px - pjesa * bx;
  const dy = py - pjesa * by;
  return { distanca_m: Math.sqrt(dx * dx + dy * dy), pjesa };
}

export type RrugaEPergatitur = {
  koordinatat: Pike[];
  // Distanca nga fillimi i rrugës deri te çdo pikë (metra).
  kumulative: number[];
  // Për çdo hap: sa metra nga fillimi bëhet manovra.
  hapatNe_m: number[];
};

// Përgatitet një herë për çdo rrugë: distancat kumulative dhe vendi i çdo manovre përgjatë rrugës.
// Manovrat kërkohen me radhë përpara, që një rrugë që kalon dy herë pranë së njëjtës pikë të mos
// ngatërrohet.
export function pergatitRrugen(
  koordinatat: Pike[],
  vendetEHapave: Pike[],
): RrugaEPergatitur {
  const kumulative = [0];
  for (let i = 1; i < koordinatat.length; i++) {
    kumulative.push(
      kumulative[i - 1] + distanca(koordinatat[i - 1], koordinatat[i]),
    );
  }
  const hapatNe_m: number[] = [];
  let ngaIndeksi = 0;
  for (const vendi of vendetEHapave) {
    let mePari = ngaIndeksi;
    let meEMira = Infinity;
    for (let i = ngaIndeksi; i < koordinatat.length; i++) {
      const d = distanca(vendi, koordinatat[i]);
      if (d < meEMira) {
        meEMira = d;
        mePari = i;
      }
    }
    ngaIndeksi = mePari;
    hapatNe_m.push(kumulative[mePari] ?? 0);
  }
  return { koordinatat, kumulative, hapatNe_m };
}

export type Progresi = {
  // Indeksi i hapit të radhës (manovra që vjen).
  hapi: number;
  // Metra deri te manovra e radhës.
  deriHapit_m: number;
  // Metra deri në fund të rrugës.
  mbetur_m: number;
  // Sa larg është klienti nga vija e rrugës.
  devijimi_m: number;
  iArritur: boolean;
};

// Pragu: kur manovra është më afër se kaq pas klientit, konsiderohet e kryer.
const TOLERANCA_E_HAPIT_M = 8;
// Brenda kësaj distance nga Studio, klienti ka arritur.
const PRAGU_I_MBERRITJES_M = 30;
// Kaq metra para fundit të rrugës, rruga quhet e kryer.
const FUNDI_I_RRUGES_M = 15;
// Më larg se kaq nga vija, rruga rillogaritet.
const PRAGU_I_DEVIJIMIT_M = 50;

export function progresi(r: RrugaEPergatitur, p: Pike, fundi: Pike): Progresi {
  const { koordinatat, kumulative, hapatNe_m } = r;
  const gjatesia = kumulative[kumulative.length - 1] ?? 0;

  // Segmenti më i afërt i rrugës dhe pozita e klientit përgjatë saj.
  let devijimi = Infinity;
  let pozita = 0;
  if (koordinatat.length === 1) {
    devijimi = distanca(p, koordinatat[0]);
  }
  for (let i = 0; i < koordinatat.length - 1; i++) {
    const s = mbiSegment(p, koordinatat[i], koordinatat[i + 1]);
    if (s.distanca_m < devijimi) {
      devijimi = s.distanca_m;
      pozita = kumulative[i] + s.pjesa * (kumulative[i + 1] - kumulative[i]);
    }
  }

  // Hapi 0 është nisja; hapi i radhës është manovra e parë që s'është kaluar ende.
  let hapi = hapatNe_m.length - 1;
  for (let k = 1; k < hapatNe_m.length; k++) {
    if (hapatNe_m[k] > pozita + TOLERANCA_E_HAPIT_M) {
      hapi = k;
      break;
    }
  }
  hapi = Math.max(0, hapi);

  const mbetur = Math.max(0, gjatesia - pozita);
  return {
    hapi,
    deriHapit_m: Math.max(0, (hapatNe_m[hapi] ?? gjatesia) - pozita),
    mbetur_m: mbetur,
    devijimi_m: Number.isFinite(devijimi) ? devijimi : 0,
    // Me makinë rruga mbaron te rruga më e afërt, jo te dera: edhe fundi i saj është mbërritje.
    iArritur:
      distanca(p, fundi) < PRAGU_I_MBERRITJES_M ||
      (mbetur < FUNDI_I_RRUGES_M && devijimi < PRAGU_I_MBERRITJES_M),
  };
}

// Distanca e lexueshme për udhëzimin me zë dhe banerin: rrumbullakim si te navigimi
// ("50 m", "200 m", "1,2 km").
export function rrumbullakoPerNavigim(metra: number): number {
  if (metra < 100) return Math.max(10, Math.round(metra / 10) * 10);
  if (metra < 1000) return Math.round(metra / 50) * 50;
  return Math.round(metra / 100) * 100;
}

// Rrugët e serverit nga më e shkurtra te më e gjata; klienti mund ta zgjedhë cilëndo.
export function renditRruget<T extends { distance: number }>(rruget: T[]): T[] {
  return [...rruget].sort((a, b) => a.distance - b.distance).slice(0, 3);
}

// Drejtimi nga a te b në gradë (0 = veri, 90 = lindje).
export function drejtimiMes(a: Pike, b: Pike): number {
  const dx =
    (b.longitude - a.longitude) * Math.cos(a.latitude * SHKALLA);
  const dy = b.latitude - a.latitude;
  return (Math.atan2(dx, dy) / SHKALLA + 360) % 360;
}

// ── Cilësia e GPS-it ───────────────────────────────────────────────────────

// `saktesia` është rrezja e gabimit në metra, siç e jep telefoni.
export type PikaGPS = { lat: number; lng: number; saktesia: number | null };

// Gjatë navigimit, leximet më të pasakta se kaq nuk e lëvizin klientin në hartë.
export const SAKTESIA_MINIMALE_M = 60;

const siPike = (p: PikaGPS): Pike => ({ latitude: p.lat, longitude: p.lng });

// Leximi i parë i GPS-it është shpesh i pasaktë. Rruga niset sërish kur klienti ka lëvizur, ose kur
// pika bëhet dukshëm më e saktë dhe del në një vend tjetër.
export function duhetNisjeERe(nisja: PikaGPS | null, pika: PikaGPS): boolean {
  if (!nisja) return true;
  const larg = distanca(siPike(nisja), siPike(pika));
  if (larg > 40) return true;
  return (
    larg > 10 &&
    nisja.saktesia !== null &&
    pika.saktesia !== null &&
    pika.saktesia < nisja.saktesia / 2
  );
}

// A ka dalë klienti nga rruga? Pasaktësia e GPS-it zbritet, dhe pa u larguar nga nisja s'ka çka të
// rillogaritet: në oborr rruga më e afërt mund të jetë larg që në fillim.
export function kaDaleNgaRruga(
  devijimi_m: number,
  nisja: PikaGPS,
  pika: PikaGPS,
): boolean {
  return (
    devijimi_m - (pika.saktesia ?? 0) / 2 > PRAGU_I_DEVIJIMIT_M &&
    distanca(siPike(nisja), siPike(pika)) > 30
  );
}
