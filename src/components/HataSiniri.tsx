// HATA SINIRI — bir ekran çökünce bütün uygulama BEYAZ kalmasın.
//
// ⚠️ NEDEN: uygulamada hiç hata sınırı yoktu. React bir bileşende yakalanmamış
// istisna görünce BÜTÜN ağacı söküyor; Capacitor'da adres çubuğu da olmadığı
// için çocuğun önünde bembeyaz, çıkışı olmayan bir ekran kalıyordu (tek çare
// uygulamayı kapatıp açmak). Denetimde ölçüldü: geçersiz bir Flashcard adresi
// (`/konu/yok/yok/flashcard`) tam olarak bunu yapıyordu.
//
// ⚠️ SINIR ROTALARIN ETRAFINDA, ALT MENÜNÜN İÇİNDE DEĞİL: çökme yalnız sayfa
// alanını kaplar, alttaki menü (Ana · Bahçem · Oyunlar …) çalışmaya devam eder.
// Adres değişince (`sifirlaAnahtari`) sınır kendini sıfırlar — çocuk menüden
// başka sayfaya geçince o sayfa normal açılır.
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Değişince hata durumu temizlenir (rota adresi verilir). */
  sifirlaAnahtari?: string;
}
interface State { hata: Error | null }

export class HataSiniri extends Component<Props, State> {
  state: State = { hata: null };

  static getDerivedStateFromError(hata: Error): State {
    return { hata };
  }

  componentDidCatch(hata: Error, bilgi: ErrorInfo) {
    console.error("Ekran çöktü:", hata, bilgi.componentStack);
  }

  componentDidUpdate(onceki: Props) {
    if (this.state.hata && onceki.sifirlaAnahtari !== this.props.sifirlaAnahtari) {
      this.setState({ hata: null });
    }
  }

  render() {
    if (!this.state.hata) return this.props.children;
    // ⚠️ Yedek ekran BAĞIMLILIKSIZ: maskot, çeviri, abonelik gibi başka bir
    // modüle dokunursa çökmenin sebebi o modülse yedek de çöker.
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[image:var(--gradient-sky)] px-6 pb-24 text-center">
        <div className="text-6xl" aria-hidden>🙈</div>
        <h1 className="text-2xl font-extrabold text-foreground">Bir şey ters gitti</h1>
        <p className="max-w-xs text-sm font-bold text-muted-foreground">
          Bu ekran açılamadı. Ana sayfaya dönüp yeniden deneyebilirsin.
        </p>
        <button
          onClick={() => window.location.assign("/")}
          className="mt-2 rounded-full tus tus-zumrut px-7 py-3.5 text-base font-extrabold"
        >
          Ana sayfaya dön
        </button>
        <button
          onClick={() => window.location.reload()}
          className="rounded-full tus tus-ince tus-beyaz px-6 py-2.5 text-sm font-extrabold"
        >
          Yeniden dene
        </button>
        {/* Büyükler için: hatanın kendisi (ekran görüntüsüyle bildirilebilsin — telefonda konsol yok). */}
        <details className="mt-3 max-w-sm text-left text-[11px] text-muted-foreground">
          <summary className="cursor-pointer text-center font-bold">Büyükler için: ayrıntı</summary>
          <pre className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-card/80 p-2 font-mono" data-test="hata-ayrinti">
            {String(this.state.hata?.message ?? this.state.hata)}
            {"\n"}
            {(this.state.hata?.stack ?? "").split("\n").slice(0, 6).join("\n")}
          </pre>
        </details>
      </div>
    );
  }
}
