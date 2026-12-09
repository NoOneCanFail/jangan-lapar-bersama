-- Haushalt verlassen, solange man noch allein ist (z. B. wenn beide aus Versehen eine Rolle
-- gewählt und damit zwei Haushalte angelegt haben). Danach kann man mit einem Code beitreten.
-- Wer schon zu zweit verbunden ist, kann so nichts löschen.
create function public.leave_household() returns void
language plpgsql security definer set search_path = '' as $$
declare
  hid uuid := public.my_household();
begin
  if hid is null then return; end if;
  if (select count(*) from public.members where household_id = hid) >= 2 then
    raise exception 'Ihr seid schon zu zweit verbunden.';
  end if;
  delete from public.households where id = hid; -- löscht Mitgliedschaft, Anfragen, Status, Gefrierfach mit
end $$;
revoke execute on function public.leave_household() from public, anon;
grant execute on function public.leave_household() to authenticated;
