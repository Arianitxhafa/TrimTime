// Përmbajtja e kodeve QR të aplikacionit. Skema është e para te "scheme" në app.json, që kodi të
// hapë aplikacionin edhe kur skanohet me kamerën e telefonit.

export const SKEMA = "studioburimi";

export function qrILokalit(lokaliId: string): string {
  return `${SKEMA}://lokali/${lokaliId}`;
}

export type QrILexuar = { lloji: "lokali"; lokaliId: string } | null;

// Pranon edhe lidhjet e Expo Go (exp://…/--/lokali/<id>), jo vetëm studioburimi://.
export function lexoQr(teksti: string): QrILexuar {
  const lokali = teksti.match(/lokali\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  if (lokali) return { lloji: "lokali", lokaliId: lokali[1].toLowerCase() };
  return null;
}
