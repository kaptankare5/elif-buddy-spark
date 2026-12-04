-- Elif Ba → oyunlar-ortak (xokzwpcgxuauwwogznzn) — 4 Aralık 2026
-- ✅ 4 Aralık 2026'da SQL Editor'de çalıştırıldı. Tekrar çalıştırmak zararsız (zaten
--    güncellenmişse "6 parametreli sürüm yok" diye bilgi verip hiçbir şey yapmaz).
--
-- Ne yapar: Elif Ba'nın cevap kayıtları (answer_events) "elifba" etiketiyle yazılsın diye
-- record_letter_answer fonksiyonuna isteğe bağlı bir _app parametresi ekler.
-- ⚠️ ENDLESS MUM ETKİLENMEZ: parametrenin varsayılanı 'endlessmum'; Endless Mum fonksiyonu
-- eskisi gibi 6 parametreyle çağırır ve aynı sonucu alır.
-- ⚠️ CANLI TANIM ÜSTÜNDE ÇALIŞIR, GÖVDEYİ YENİDEN YAZMAZ: canlıdaki fonksiyonun gövdesi
-- Endless Mum deposundaki oyunlar-ortak-endlessmum.sql'den FARKLIYDI (md5 tutmadı) — sonradan
-- değiştirilmiş. Dosyadan yazmak o değişiklikleri geri alırdı. Bu yüzden canlı tanım okunur,
-- yalnız imza ve answer_events satırı değiştirilir; iki yerden biri bulunamazsa hata verip durur.
-- ⚠️ ESKİ 6 PARAMETRELİ SÜRÜM SİLİNİR: ikisi birlikte dururken 6 parametreli çağrı
-- hangisine gideceğini seçemez ve hata verir.

do $$
declare
  eski text;
  yeni text;
begin
  select pg_get_functiondef(p.oid) into eski
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'record_letter_answer' and p.pronargs = 6;

  if eski is null then
    raise notice '6 parametreli record_letter_answer yok — zaten güncellenmiş, bir şey yapılmadı.';
    return;
  end if;

  yeni := replace(eski,
    '_mode text DEFAULT NULL::text)',
    '_mode text DEFAULT NULL::text, _app text DEFAULT ''endlessmum''::text)');
  if yeni = eski then raise exception 'imza bulunamadı'; end if;

  eski := yeni;
  yeni := replace(eski,
    'insert into public.answer_events (user_id, topic_id, letter_id, game_id, correct, response_ms, mode)',
    'insert into public.answer_events (user_id, topic_id, letter_id, game_id, correct, response_ms, mode, app)');
  if yeni = eski then raise exception 'answer_events sütun listesi bulunamadı'; end if;

  eski := yeni;
  yeni := replace(eski,
    'values (_uid, _topic_id, _letter_id, _game_id, coalesce(_correct, false), _response_ms, _mode);',
    'values (_uid, _topic_id, _letter_id, _game_id, coalesce(_correct, false), _response_ms, _mode, coalesce(nullif(trim(_app), ''''), ''endlessmum''));');
  if yeni = eski then raise exception 'answer_events values satırı bulunamadı'; end if;

  drop function public.record_letter_answer(text, text, boolean, text, integer, text);
  execute yeni;
  grant execute on function public.record_letter_answer(text, text, boolean, text, integer, text, text) to authenticated;
end $$;

-- Denetim: tek satır, 7 parametreli olmalı.
select oidvectortypes(proargtypes) as imza from pg_proc where proname = 'record_letter_answer';
