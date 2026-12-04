-- Elif Ba → oyunlar-ortak (xokzwpcgxuauwwogznzn) — 4 Aralık 2026
-- Supabase → oyunlar-ortak → SQL Editor'de BİR KEZ çalıştır. Tekrar çalıştırmak zararsız.
--
-- Ne yapar: Elif Ba'nın cevap kayıtları (answer_events) "elifba" etiketiyle yazılsın diye
-- record_letter_answer fonksiyonuna isteğe bağlı bir _app parametresi ekler.
-- ⚠️ ENDLESS MUM ETKİLENMEZ: parametrenin varsayılanı 'endlessmum'; Endless Mum fonksiyonu
-- eskisi gibi 6 parametreyle çağırır ve aynı sonucu alır.
-- ⚠️ ESKİ 6 PARAMETRELİ SÜRÜM SİLİNİR: ikisi birlikte dururken 6 parametreli çağrı
-- hangisine gideceğini seçemez ve hata verir (iki aday da uyuyor).
-- Tablolar zaten var (oyunlar-ortak-endlessmum.sql); yeni tablo AÇILMAZ.
-- Elif Ba'nın konu kimlikleri (harfler, harekeler, cezm…) Endless Mum'unkilerle çakışmıyor,
-- bu yüzden letter_stats'a etiket gerekmiyor.

begin;

drop function if exists public.record_letter_answer(text, text, boolean, text, integer, text);

create or replace function public.record_letter_answer(_topic_id text, _letter_id text, _correct boolean, _game_id text default null::text, _response_ms integer default null::integer, _mode text default null::text, _app text default 'endlessmum'::text)
returns public.letter_stats language plpgsql set search_path to 'public' as $function$
declare
  _uid uuid := auth.uid();
  _existing public.letter_stats%rowtype;
  _result public.letter_stats%rowtype;
  _add_ms bigint := 0;
  _new_shown integer;
  _new_correct integer;
  _new_wrong integer;
  _new_level smallint;
  _new_total_ms bigint;
  _new_knew_before boolean;
  _learned_now boolean := false;
begin
  if _uid is null then
    raise exception 'not_authenticated';
  end if;

  if _topic_id is null or length(trim(_topic_id)) = 0
     or _letter_id is null or length(trim(_letter_id)) = 0 then
    raise exception 'invalid_answer_target';
  end if;

  if _response_ms is not null and _response_ms > 0 then
    _add_ms := least(_response_ms, 60000)::bigint;
  end if;

  insert into public.answer_events (user_id, topic_id, letter_id, game_id, correct, response_ms, mode, app)
  values (_uid, _topic_id, _letter_id, _game_id, coalesce(_correct, false), _response_ms, _mode, coalesce(nullif(trim(_app), ''), 'endlessmum'));

  loop
    select * into _existing
    from public.letter_stats
    where user_id = _uid and topic_id = _topic_id and letter_id = _letter_id
    for update;

    if found then
      _new_shown := coalesce(_existing.shown_count, 0) + 1;
      _new_correct := coalesce(_existing.correct_count, 0) + case when coalesce(_correct, false) then 1 else 0 end;
      _new_wrong := coalesce(_existing.wrong_count, 0) + case when coalesce(_correct, false) then 0 else 1 end;
      _new_level := case when coalesce(_correct, false)
        then least(4, greatest(1, coalesce(_existing.level, 1)) + 1)
        else greatest(1, greatest(1, coalesce(_existing.level, 1)) - 1)
      end;
      _new_total_ms := coalesce(_existing.total_response_ms, 0) + _add_ms;
      _new_knew_before := _existing.knew_before;

      if _new_shown <= 2 then
        if _new_shown = 2 then
          _new_knew_before := (_new_correct = 2);
        end if;
      elsif not coalesce(_correct, false) and _new_level < 3 then
        _new_knew_before := false;
      end if;

      _learned_now := (_new_level >= 3 and _existing.learned_at is null and _new_knew_before is distinct from true);

      update public.letter_stats
      set shown_count = _new_shown,
          correct_count = _new_correct,
          wrong_count = _new_wrong,
          level = _new_level,
          knew_before = _new_knew_before,
          learned_at = case when _learned_now then now() else _existing.learned_at end,
          time_to_learn_ms = case when _learned_now then _new_total_ms else _existing.time_to_learn_ms end,
          total_response_ms = _new_total_ms,
          last_seen_at = now()
      where id = _existing.id and user_id = _uid
      returning * into _result;
      return _result;
    end if;

    begin
      _new_shown := 1;
      _new_correct := case when coalesce(_correct, false) then 1 else 0 end;
      _new_wrong := case when coalesce(_correct, false) then 0 else 1 end;
      _new_level := case when coalesce(_correct, false) then 2 else 1 end;
      _new_total_ms := _add_ms;

      insert into public.letter_stats (
        user_id, topic_id, letter_id, shown_count, correct_count, wrong_count, level,
        knew_before, learned_at, time_to_learn_ms, total_response_ms, first_seen_at, last_seen_at
      ) values (
        _uid, _topic_id, _letter_id, _new_shown, _new_correct, _new_wrong, _new_level,
        null, null, null, _new_total_ms, now(), now()
      )
      returning * into _result;
      return _result;
    exception when unique_violation then
      null;
    end;
  end loop;
end;
$function$;

grant execute on function public.record_letter_answer(text, text, boolean, text, integer, text, text) to authenticated;

commit;

-- Denetim (isteğe bağlı): tek satır dönmeli, 7 parametreli.
-- select oidvectortypes(proargtypes) from pg_proc where proname = 'record_letter_answer';
