-- Kein Wochenrhythmus mehr: Gerichte werden auf Anfrage vorgekocht. Nur die Meldungen ändern sich.
create or replace function public.limit_wishes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.wishes where household_id = new.household_id) >= 12 then
    raise exception 'Höchstens 12 Anfragen gleichzeitig.' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function public.protect_current_wish() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  head uuid;
  st text;
begin
  -- Löschen über Kaskade (Haushalt wird gelöscht) nicht blockieren
  if pg_trigger_depth() > 1 then return old; end if;
  select status into st from public.week_state where household_id = old.household_id;
  select id into head from public.wishes where household_id = old.household_id order by created_at, id limit 1;
  if st is distinct from 'gewuenscht' and head = old.id then
    raise exception 'Dafür ist schon eingekauft.' using errcode = 'P0001';
  end if;
  return old;
end $$;

create or replace function public.handover(p_portions int default 5) returns text
language plpgsql security definer set search_path = '' as $$
declare
  hid uuid := public.my_household();
  w record;
  dish text;
begin
  if hid is null then raise exception 'Nicht gekoppelt.'; end if;
  if p_portions not between 1 and 20 then raise exception 'Ungültige Portionen.'; end if;
  perform 1 from public.week_state where household_id = hid for update;
  select * into w from public.wishes where household_id = hid order by created_at, id limit 1;
  if w.id is null then raise exception 'Keine offene Anfrage.'; end if;
  dish := coalesce(w.chosen_dish_id, w.dish_id);
  if dish is null then raise exception 'Erst ein Gericht für die Überraschung auswählen.'; end if;

  insert into public.freezer_items (household_id, dish_id, portions) values (hid, dish, p_portions);
  update public.week_state set status = 'gewuenscht', side_on = true, checked = '{}'::jsonb, updated_at = now()
    where household_id = hid;
  delete from public.wishes where id = w.id;
  return dish;
end $$;
