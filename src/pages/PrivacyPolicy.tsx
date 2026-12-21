import { Link } from "react-router-dom";
import { RouteHead } from "@/components/RouteHead";
import { appleGirisAcik } from "@/lib/platformMagaza";

// ⚠️ Her cümle kodda doğrulanmış bir davranışı anlatır (21 Aralık 2026). Hesaba eşitlenen veri değişirse
// (`src/lib/bulutIlerleme.ts`, `src/lib/bulutKayit.ts`) bu metin de değişir. Endless Mum'dan kalma eski metin
// ("anonim kimlik oluşturulur", "Endless Mum") gerçeğe uymuyordu; değiştirildi.
// 🍎 Apple ile giriş açık değilken (`VITE_APPLE_GIRIS`) metin eskisiyle harfi harfine aynıdır (bekçi `appleIos.test.tsx`).
export default function PrivacyPolicy() {
  const apple = appleGirisAcik();
  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <RouteHead
        title="Gizlilik Politikası — ElifMim"
        description="ElifMim'in çocuklara yönelik gizlilik politikası: hangi verileri işliyoruz, nasıl saklıyoruz ve haklarınız."
        path="/privacy-policy"
      />
      <main className="container mx-auto max-w-2xl">
        <Link to="/" className="text-primary text-sm font-semibold underline">← Ana sayfa</Link>
        <h1 className="mt-4 mb-2 text-3xl font-extrabold text-primary">Gizlilik Politikası</h1>
        <p className="text-sm text-muted-foreground mb-6">ElifMim (Elif Ba) — Son güncelleme: {apple ? "22 Aralık 2026" : "21 Aralık 2026"}</p>

        <section className="space-y-4 text-sm leading-relaxed text-foreground">
          <h2 className="text-xl font-bold mt-6">Kısaca</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Uygulama hesapsız kullanılır; o zaman ilerleme yalnız bu cihazda durur.</li>
            <li>Veli isterse {apple ? "Google ya da Apple" : "Google"} hesabıyla giriş yaparak ilerlemeyi yedekler.</li>
            <li>Reklam yok, kullanım ölçümü yok, ödeme yok.</li>
            <li>Çocuğun adı, fotoğrafı ya da doğum tarihi istenmez.</li>
          </ul>

          <h2 className="text-xl font-bold mt-6">Hesapsız kullanım</h2>
          <p>
            Öğrenilen harfler, seviyeler, oyun kayıtları ve ayarlar yalnız bu cihazın tarayıcı deposunda (uygulamada
            uygulamanın kendi deposunda) tutulur ve hiçbir sunucuya gönderilmez. Tarayıcı verisi silinirse ya da
            uygulama kaldırılırsa bu ilerleme de silinir.
          </p>

          <h2 className="text-xl font-bold mt-6">İsteğe bağlı hesap ve yedek</h2>
          <p>
            Hesap yalnız {apple ? "Google ya da Apple" : "Google"} ile ve bir veli doğrulamasından sonra açılır. Hesap <b>Endless Mum ile ortaktır</b>: aynı{" "}
            {apple ? "Google ya da Apple" : "Google"} hesabıyla iki uygulamaya da girilebilir. İki uygulamanın verisi hesapta <b>ayrı</b> tutulur; ElifMim,
            Endless Mum'un verisini okumaz ve ona yazmaz.
          </p>
          <p>Hesap açıldığında saklananlar:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Google'ın giriş sırasında paylaştığı bilgiler: e-posta adresi, ad ve profil resmi bağlantısı.</li>
            {apple && (
              <li>
                Apple ile girişte Apple'ın paylaştığı bilgiler: e-posta adresi (veli gizlemeyi seçerse Apple'ın verdiği
                yönlendirme adresi) ve ad. Hesap silinince Apple yetkisi de geri alınabilsin diye Apple'ın verdiği giriş
                anahtarı hesap silinene kadar saklanır.
              </li>
            )}
            <li>Harf ve hece kartlarının öğrenme durumu: seviye, doğru/toplam cevap sayısı, cevap süreleri, son görülme zamanı.</li>
            <li>Atlanan ve girilen konular, soru sıklığı kaydı (günlük soru sayısı ve oynama süresi).</li>
            <li>Oyun kayıtları: Harf Çiftliği kaydı, oyun rekorları, bölüm yıldızları, açılan bölümler.</li>
            <li>Bu cihaza özgü rastgele bir numara (aynı hesapla kullanılan cihazları ayırmak için).</li>
          </ul>
          <p>
            Hoca Modu'ndaki öğrenci profillerinin ilerlemesi hesaba gönderilmez, yalnız cihazda kalır. Veriler Supabase
            bulut veritabanı hizmetinde saklanır ve yalnız hesabın sahibi tarafından okunabilir.
          </p>

          <h2 className="text-xl font-bold mt-6">Veriler Kimseyle Paylaşılır mı?</h2>
          <p>
            Hayır. Veriler satılmaz, reklam ya da pazarlama için kullanılmaz. Yalnız ilerlemeyi yedeklemek ve başka cihazda
            sürdürmek için kullanılır.
          </p>

          <h2 className="text-xl font-bold mt-6">Üçüncü taraf hizmetler</h2>
          <p>
            Google ile giriş Google tarafından yapılır.{apple && " Apple ile giriş Apple tarafından yapılır."} Yazı tipleri Google Fonts'tan yüklenir ve bazı konu sayfalarında
            YouTube videosu gömülüdür; bu hizmetler kendi gizlilik politikalarına tabidir.
          </p>

          <h2 className="text-xl font-bold mt-6">Verilerimi Nasıl Silebilirim?</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Cihazdaki ilerleme: Ayarlar → Cihaz verileri.</li>
            <li>
              Hesaptaki veri: Ayarlar → Hesaptan silme. Üç seçenek vardır: yalnız ElifMim (Elif Ba) verisi, yalnız Endless
              Mum verisi ya da hesabın tamamı (iki uygulamanın verisiyle birlikte).
            </li>
            <li>Silme talebini aşağıdaki adrese e-postayla da iletebilirsiniz.</li>
          </ul>

          <h2 className="text-xl font-bold mt-6">Çocuklar</h2>
          <p>
            Uygulama çocuklar için hazırlanmıştır. Hesap açma ve hesaptaki veriyi silme işlemleri veli doğrulamasının arkasındadır ve
            veli tarafından yapılmalıdır.
          </p>

          <h2 className="text-xl font-bold mt-6">İletişim</h2>
          <p>
            Bize e-postayla ya da başka yollarla ulaşırsanız paylaştığınız iletişim bilgileri yalnız size cevap vermek
            için kullanılır. Gizlilikle ilgili sorular ve veri silme talepleri için:{" "}
            <a href="mailto:yamik21@itu.edu.tr" className="text-primary underline">yamik21@itu.edu.tr</a>
          </p>
        </section>
      </main>
    </div>
  );
}
