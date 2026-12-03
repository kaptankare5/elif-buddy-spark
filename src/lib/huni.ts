// HUNİ (kullanıcı yolculuğu ölçümü) — Elif Ba'da KAPALI.
//
// Oyunlar Endless Mum'dan taşındı; orada bu modül oyun olaylarını buluta
// gönderiyordu. Elif Ba'da o altyapı (Supabase tablosu, pazarlama paneli)
// yok ve kullanıcı kararıyla veritabanına dokunulmadı. Çağrılar aynı
// imzayla kalır, hiçbir şey göndermez — oyun kodu değişmeden çalışır.

export type HuniOlay = string;
export type Ayrinti = Record<string, string | number | boolean | null>;

export function huniAcik(): boolean { return false; }
export function huniGirisDurumu(_v: boolean) { /* kapalı */ }
export function huni(_olay: HuniOlay, _ayrinti: Ayrinti = {}, _yol?: string) { /* kapalı */ }
export function huniOyun(_app: string, _olay: string, _ayrinti: Ayrinti = {}) { /* kapalı */ }
export function huniHemenGonder() { /* kapalı */ }
export function huniBirKezYazildi(_olay: HuniOlay): boolean { return false; }
export function huniBirKez(_olay: HuniOlay, _ayrinti: Ayrinti = {}) { /* kapalı */ }
