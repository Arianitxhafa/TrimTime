import type { Gjuha } from "../i18n";

type Dergo = (perdoruesiId: string, gjuha: Gjuha) => Promise<boolean>;

// Mban gjuhën e profilit në server njësoj me atë të aplikacionit. E kujton gjuhën e fundit që mori
// serveri: profili në memorie mbetet i vjetër pas ndryshimit, dhe kthimi në shqip nuk dërgohej.
// Dërgimet bëhen njëri pas tjetrit, që i fundit të jetë gjithmonë zgjedhja e fundit.
export function krijoGjuhenNeServer(dergo: Dergo) {
  let eFundit: { id: string; gjuha: Gjuha } | null = null;
  let radha: Promise<void> = Promise.resolve();

  return function perditeso(id: string, gjuhaEProfilit: Gjuha, gjuha: Gjuha): Promise<void> {
    const neServer = eFundit?.id === id ? eFundit.gjuha : gjuhaEProfilit;
    if (neServer === gjuha) return radha;
    const kjo = { id, gjuha };
    eFundit = kjo;
    radha = radha.then(async () => {
      const uRuajt = await dergo(id, gjuha).catch(() => false);
      // Pa internet: harrohet, që herën tjetër të provohet sërish.
      if (!uRuajt && eFundit === kjo) eFundit = null;
    });
    return radha;
  };
}
