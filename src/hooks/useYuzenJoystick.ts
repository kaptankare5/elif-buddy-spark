// 🕹️ Yüzen joystick'in React kancası — kuralları `src/lib/yuzenJoystick.ts`te.
// Bir oyuna eklemek: `.claude/skills/yuzen-joystick/SKILL.md`.
//
// Kullanım (özet):
//   const girdiRef = useRef({ x: 0, z: 0 });            // oyun döngüsü her karede okur
//   const joy = useYuzenJoystick({ girdiRef, engelli: () => !!modalRef.current, onDokunus });
//   <canvas className="touch-none" {...joy.yuzeyProps} />
//   <YuzenJoystick joy={joy.joy} />
//   useEffect(() => { if (modal) joy.sifirla(); }, [modal]);   // ⚠️ şart, aşağıya bak
import { useCallback, useRef, useState, type MutableRefObject, type PointerEvent } from "react";
import { joyGuncelle, dokunusMu, SURUKLEME_ESIGI, JOY_YARICAP } from "@/lib/yuzenJoystick";

export interface JoyGorunum { tx: number; ty: number; kx: number; ky: number }

export interface YuzenJoystickAyar {
  /** Yürüme girdisinin yazıldığı ref: x sağ, z ekranın aşağısı, boyu 0..1. */
  girdiRef: MutableRefObject<{ x: number; z: number }>;
  /**
   * true dönerse yeni sürükleme joystick'e DÖNÜŞMEZ ve kalkan kısa dokunuş `onDokunus`a GİTMEZ (pencere, soru,
   * ara sahne, ayar paneli). Bırakma anında yeniden sorulur: parmak değdikten sonra açılan pencere de sayılır.
   */
  engelli?: () => boolean;
  /** Sürükleme joystick'e dönüştüğü an (ör. ses kilidini açmak için). */
  onBasla?: () => void;
  /** Sürüklemeden kalkan kısa dokunuş (ekran px). Verilmezse dokunuş yok sayılır. */
  onDokunus?: (x: number, y: number) => void;
  /** Topuzun gidebildiği en uzak yer (px). */
  yaricap?: number;
  /**
   * Parmak DEĞDİĞİ AN (kalkmasını beklemeden). true dönerse iş yapılmıştır: bu parmak kalkınca
   * `onDokunus` ÇAĞRILMAZ; parmak sürüklenirse yine joystick olur. Aksiyon anları için (zıplama):
   * dokunuşu bırakmada işlemek tepkiye parmağın ekranda kaldığı süreyi (~0.1-0.2 sn) ekliyordu.
   */
  onBasis?: (x: number, y: number) => boolean;
  /**
   * Joystick parmağı ekrandayken İKİNCİ parmak değdi (iki elle oynama: biri yürütür, öteki basar).
   * Verilmezse ikinci parmak eskisi gibi yok sayılır.
   */
  onIkinci?: (x: number, y: number) => void;
  /** Sürüklemenin joystick'e dönüştüğü eşik (px); verilmezse `SURUKLEME_ESIGI`. */
  esik?: () => number;
  /**
   * ↔️ BÖLÜNMÜŞ EKRAN (kullanıcı, 24 Kasım 2026: yatay tutarken *"sol tarafta hareket çubuğu olsun, sağ tarafta basınca
   * kazsın"*). Parmağın değdiği yere göre: "joy" = yalnız joystick (dokunuş iş yapmaz), "eylem" = yalnız iş (joystick
   * olmaz, kısa dokunuş `onDokunus`a gider). İki taraf BİRBİRİNDEN BAĞIMSIZ: sağda basılı duran parmak varken sola değen
   * parmak yine joystick olur (eskiden ilk parmak joystick'i tutuyor, ikincisi yürütemiyordu). null = eski tek yüzey.
   */
  bolge?: (x: number, y: number, tur: string) => "joy" | "eylem" | null;
  /**
   * Bölünmüş ekranın joystick yanından SÜRÜKLENMEDEN kalkan kısa dokunuş. Verilmezse yok sayılır (sol yan yalnız yürütür);
   * verilirse yalnız gerçekten iş olan yerde iş yapmak çağırana kalır (çiftlikte: soru kartının üstü).
   */
  onJoyDokunus?: (x: number, y: number) => void;
}

export function useYuzenJoystick(ayar: YuzenJoystickAyar) {
  // Ayarlar ref'te: çağıran her render'da yeni işlev verse de işleyiciler kararlı kalır.
  const ayarRef = useRef(ayar);
  ayarRef.current = ayar;
  const [joy, setJoy] = useState<JoyGorunum | null>(null);
  const parmakRef = useRef<null | { id: number; sx: number; sy: number; t: number; aktif: boolean; tx: number; ty: number; yapildi: boolean; joyYani?: boolean }>(null);
  /** Bölünmüş ekranın eylem yanındaki parmaklar (joystick olmaz; kısa kalkış dokunuştur). */
  const eylemRef = useRef(new Map<number, { sx: number; sy: number; t: number }>());

  const onPointerDown = useCallback((e: PointerEvent<HTMLElement>) => {
    const b = ayarRef.current.bolge?.(e.clientX, e.clientY, e.pointerType) ?? null;
    if (b === "eylem") {
      eylemRef.current.set(e.pointerId, { sx: e.clientX, sy: e.clientY, t: performance.now() });
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* eski WebView */ }
      return;
    }
    if (b === "joy") {
      if (parmakRef.current) return;                    // sol yanda ikinci parmak: yok sayılır
      // yapildi: true → bu parmak kalkınca `onDokunus` ÇAĞRILMAZ (sol yan yürütür); kısa dokunuşu `onJoyDokunus` alır.
      parmakRef.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: performance.now(), aktif: false, tx: e.clientX, ty: e.clientY, yapildi: true, joyYani: true };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* eski WebView */ }
      return;
    }
    if (parmakRef.current) {                            // ikinci parmak joystick'i devralmaz…
      if (!ayarRef.current.engelli?.()) ayarRef.current.onIkinci?.(e.clientX, e.clientY);   // …ama iş yapabilir
      return;
    }
    const yapildi = !ayarRef.current.engelli?.() && !!ayarRef.current.onBasis?.(e.clientX, e.clientY);
    parmakRef.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: performance.now(), aktif: false, tx: e.clientX, ty: e.clientY, yapildi };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* eski WebView */ }
  }, []);

  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    const p = parmakRef.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.aktif) {
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) <= (ayarRef.current.esik?.() ?? SURUKLEME_ESIGI)) return;
      if (ayarRef.current.engelli?.()) return;
      p.aktif = true;
      ayarRef.current.onBasla?.();
    }
    const r = joyGuncelle(p.tx, p.ty, e.clientX, e.clientY, ayarRef.current.yaricap ?? JOY_YARICAP);
    p.tx = r.tx; p.ty = r.ty;
    ayarRef.current.girdiRef.current = r.girdi;
    setJoy({ tx: r.tx, ty: r.ty, kx: r.kx, ky: r.ky });
  }, []);

  const birak = useCallback((e: PointerEvent<HTMLElement>, iptal: boolean) => {
    const ey = eylemRef.current.get(e.pointerId);
    if (ey) {
      eylemRef.current.delete(e.pointerId);
      if (iptal || ayarRef.current.engelli?.()) return;
      const esik = ayarRef.current.esik?.() ?? SURUKLEME_ESIGI;
      if (dokunusMu(Math.hypot(e.clientX - ey.sx, e.clientY - ey.sy), performance.now() - ey.t, esik)) ayarRef.current.onDokunus?.(e.clientX, e.clientY);
      return;
    }
    const p = parmakRef.current;
    if (!p || p.id !== e.pointerId) return;
    parmakRef.current = null;
    if (p.aktif) { ayarRef.current.girdiRef.current = { x: 0, z: 0 }; setJoy(null); return; }
    if (iptal || (p.yapildi && !p.joyYani) || ayarRef.current.engelli?.()) return;
    const esik = ayarRef.current.esik?.() ?? SURUKLEME_ESIGI;
    if (dokunusMu(Math.hypot(e.clientX - p.sx, e.clientY - p.sy), performance.now() - p.t, esik)) {
      if (p.joyYani) ayarRef.current.onJoyDokunus?.(e.clientX, e.clientY);
      else ayarRef.current.onDokunus?.(e.clientX, e.clientY);
    }
  }, []);
  const onPointerUp = useCallback((e: PointerEvent<HTMLElement>) => birak(e, false), [birak]);
  const onPointerCancel = useCallback((e: PointerEvent<HTMLElement>) => birak(e, true), [birak]);

  /**
   * ⚠️ PENCERE/SORU AÇILINCA ÇAĞIR. Üstüne bir şey açılınca yüzey parmağın
   * bırakma olayını hiç almayabilir; sıfırlanmazsa pencere kapanınca karakter
   * kendiliğinden yürümeye devam eder (Kelime Çiftliği'nde yaşandı).
   */
  const sifirla = useCallback(() => {
    ayarRef.current.girdiRef.current = { x: 0, z: 0 };
    parmakRef.current = null;
    eylemRef.current.clear();
    setJoy(null);
  }, []);

  return { joy, sifirla, yuzeyProps: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } };
}
