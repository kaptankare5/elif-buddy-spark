import { useCallback, useEffect, useRef } from "react";

/**
 * Bir oyunun gecikmeli/asenkron işlerini tek oturuma bağlar.
 * "Tekrar" çağrıldığında eski oturumun timer'ları iptal edilir ve nesli
 * değişir; ses/await sonradan çözülse bile eski iş yeni oyuna dokunamaz.
 */
export function useOyunOturumu() {
  const nesil = useRef(0);
  const timerlar = useRef<Map<number, () => void>>(new Map());

  const yeniOturum = useCallback(() => {
    nesil.current += 1;
    for (const [id, iptal] of timerlar.current) {
      window.clearTimeout(id);
      iptal();
    }
    timerlar.current.clear();
  }, []);

  const jeton = useCallback(() => nesil.current, []);
  const gecerli = useCallback((j: number) => j === nesil.current, []);

  const zamanla = useCallback((fn: () => void, ms: number, j?: number) => {
    const benimNeslim = j ?? nesil.current;
    const id = window.setTimeout(() => {
      timerlar.current.delete(id);
      if (benimNeslim === nesil.current) fn();
    }, ms);
    timerlar.current.set(id, () => {});
    return id;
  }, []);

  const bekle = useCallback((ms: number, j?: number) => new Promise<boolean>((resolve) => {
    const benimNeslim = j ?? nesil.current;
    let bitti = false;
    const tamamla = (ok: boolean) => {
      if (bitti) return;
      bitti = true;
      resolve(ok);
    };
    const id = window.setTimeout(() => {
      timerlar.current.delete(id);
      tamamla(benimNeslim === nesil.current);
    }, ms);
    timerlar.current.set(id, () => tamamla(false));
  }), []);

  useEffect(() => () => yeniOturum(), [yeniOturum]);

  return { yeniOturum, jeton, gecerli, zamanla, bekle };
}
