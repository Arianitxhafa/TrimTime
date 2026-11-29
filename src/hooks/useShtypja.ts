// Shtypja e butonave: aplikacioni është statik, ndaj elementi nuk zvogëlohet nën gisht.
// Hook-u mbetet që komponentët ta përdorin pa ndryshime.
const STILI_BOSH = {};
const ASGJE = () => {};

export function useShtypja(_shkallaEShtypur = 0.97) {
  return { stili: STILI_BOSH, onPressIn: ASGJE, onPressOut: ASGJE };
}
