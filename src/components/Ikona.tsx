import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import type { ColorValue, StyleProp, ViewStyle } from "react-native";

export type EmriIkones = { ios: SFSymbol; android: AndroidSymbol };

type Props = {
  emri: EmriIkones;
  madhesia?: number;
  ngjyra: ColorValue;
  style?: StyleProp<ViewStyle>;
};

export default function Ikona({ emri, madhesia = 20, ngjyra, style }: Props) {
  return (
    <SymbolView
      name={{ ios: emri.ios, android: emri.android, web: emri.android }}
      size={madhesia}
      tintColor={ngjyra}
      style={style}
    />
  );
}

export const ikonat = {
  kalendar: { ios: "calendar", android: "calendar_month" },
  gershere: { ios: "scissors", android: "content_cut" },
  mjekrra: { ios: "mustache.fill", android: "face" },
  ngjyrosja: { ios: "paintbrush.fill", android: "brush" },
  larja: { ios: "drop.fill", android: "water_drop" },
  peshqiret: { ios: "square.stack.3d.up.fill", android: "dry_cleaning" },
  avulli: { ios: "humidity.fill", android: "spa" },
  krehri: { ios: "comb.fill", android: "face_retouching_natural" },
  fenirimi: { ios: "wind", android: "air" },
  ora: { ios: "clock", android: "schedule" },
  oraPlote: { ios: "clock.fill", android: "schedule" },
  kerko: { ios: "magnifyingglass", android: "search" },
  filtrat: { ios: "slider.horizontal.3", android: "tune" },
  shto: { ios: "plus", android: "add" },
  fshi: { ios: "trash", android: "delete" },
  djathtas: { ios: "chevron.right", android: "chevron_right" },
  majtas: { ios: "chevron.left", android: "chevron_left" },
  poshte: { ios: "chevron.down", android: "expand_more" },
  yll: { ios: "star.fill", android: "star" },
  grafik: { ios: "chart.bar.fill", android: "bar_chart" },
  zhvendos: { ios: "arrow.left.arrow.right", android: "swap_horiz" },
  mbyll: { ios: "xmark", android: "close" },
  pastro: { ios: "xmark.circle.fill", android: "cancel" },
  kthe: { ios: "arrow.uturn.backward", android: "undo" },
  konfirmo: { ios: "checkmark", android: "check" },
  perfundo: { ios: "checkmark.seal.fill", android: "task_alt" },
  anulo: { ios: "calendar.badge.exclamationmark", android: "event_busy" },
  telefoni: { ios: "phone.fill", android: "call" },
  shenime: { ios: "note.text", android: "notes" },
  cmimi: { ios: "eurosign.circle", android: "euro" },
  kohezgjatja: { ios: "hourglass", android: "timer" },
  bosh: { ios: "tray", android: "inbox" },
  personi: { ios: "person.fill", android: "person" },
  cilesimet: { ios: "gearshape.fill", android: "settings" },
  dielli: { ios: "sun.max.fill", android: "light_mode" },
  hena: { ios: "moon.fill", android: "dark_mode" },
  pajisja: { ios: "iphone", android: "smartphone" },
  gjuha: { ios: "globe", android: "language" },
  zbulo: { ios: "sparkles", android: "explore" },
  harta: { ios: "map.fill", android: "map" },
  sot: { ios: "list.bullet.rectangle.fill", android: "today" },
  klientet: { ios: "person.2.fill", android: "group" },
  lokali: { ios: "storefront.fill", android: "storefront" },
  email: { ios: "envelope.fill", android: "mail" },
  dryni: { ios: "lock.fill", android: "lock" },
  syri: { ios: "eye", android: "visibility" },
  syriMbyllur: { ios: "eye.slash", android: "visibility_off" },
  dil: { ios: "rectangle.portrait.and.arrow.right", android: "logout" },
  gabim: { ios: "exclamationmark.triangle.fill", android: "warning" },
  kesh: { ios: "banknote.fill", android: "payments" },
  karte: { ios: "creditcard.fill", android: "credit_card" },
  dhurate: { ios: "gift.fill", android: "redeem" },
  etiketa: { ios: "tag.fill", android: "sell" },
  zile: { ios: "bell.fill", android: "notifications" },
  pergjigju: { ios: "arrowshape.turn.up.left.fill", android: "reply" },
  ndaj: { ios: "square.and.arrow.up", android: "share" },
  kamera: { ios: "camera.fill", android: "photo_camera" },
  asistenti: { ios: "sparkles", android: "auto_awesome" },
  foto: { ios: "photo.on.rectangle", android: "photo_library" },
  qr: { ios: "qrcode", android: "qr_code_2" },
  skano: { ios: "qrcode.viewfinder", android: "qr_code_scanner" },
  biometria: { ios: "faceid", android: "fingerprint" },
  vendi: { ios: "location.fill", android: "my_location" },
  shtepia: { ios: "house.fill", android: "home" },
  cante: { ios: "bag.fill", android: "shopping_bag" },
  paleta: { ios: "paintpalette", android: "palette" },
  fatura: { ios: "doc.text", android: "receipt_long" },
  laps: { ios: "pencil", android: "edit" },
  mesazh: { ios: "message.fill", android: "chat" },
  sms: { ios: "text.bubble.fill", android: "sms" },
  mikrofoni: { ios: "mic.fill", android: "mic" },
  ndalo: { ios: "stop.fill", android: "stop" },
  makina: { ios: "car.fill", android: "directions_car" },
  kembesor: { ios: "figure.walk", android: "directions_walk" },
  shtresat: { ios: "square.stack.3d.up.fill", android: "layers" },
  lista: { ios: "list.bullet", android: "format_list_bulleted" },
  nisja: { ios: "location.north.fill", android: "navigation" },
  kthesaMajtas: { ios: "arrow.turn.up.left", android: "turn_left" },
  kthesaDjathtas: { ios: "arrow.turn.up.right", android: "turn_right" },
  lehteMajtas: { ios: "arrow.up.left", android: "turn_slight_left" },
  lehteDjathtas: { ios: "arrow.up.right", android: "turn_slight_right" },
  drejt: { ios: "arrow.up", android: "straight" },
  kthesaU: { ios: "arrow.uturn.down", android: "u_turn_left" },
  rrethrrotullim: { ios: "arrow.triangle.turn.up.right.circle", android: "roundabout_right" },
  flamuri: { ios: "flag.checkered", android: "flag" },
  zeri: { ios: "speaker.wave.2.fill", android: "volume_up" },
  paZe: { ios: "speaker.slash.fill", android: "volume_off" },
  pamjaEPlote: { ios: "point.topleft.down.to.point.bottomright.curvepath", android: "route" },
} satisfies Record<string, EmriIkones>;
