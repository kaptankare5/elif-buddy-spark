// ANALİTİK — Elif Ba'da KAPALI (21 Aralık 2026).
//
// Bu modül Endless Mum'dan gelmişti ve girişli kullanıcıda `game_sessions`, `screen_views`,
// `learning_milestones`, `paywall_events` ve `profiles` tablolarına yazıyordu. Veritabanı Endless Mum ile
// ORTAK; o tablolar Endless Mum'undur (ortak sözleşme: Elif Ba bunlara YAZMAZ ve OKUMAZ). Giriş eskiden
// kapalı olduğu için bu çağrılar zaten hiç çalışmıyordu; giriş açılırken kapatıldı.
// Çağrılar aynı imzayla kalır (oyun sayfaları değişmeden çalışsın), hiçbir şey göndermez.

/** Ortak veritabanında Elif Ba'nın uygulama adı (satırların `app` sütunu). */
export const UYGULAMA = "elifba";

export async function startGameSession(_gameId: string, _topicId?: string | null): Promise<string | null> {
  return null;
}

export async function endGameSession(
  _sessionId: string | null,
  _stats: { correct?: number; wrong?: number; score?: number; completed?: boolean; startedAt: number },
): Promise<void> { /* kapalı */ }
