-- Nur für den Zweitlauf E2E_POLICIES=1: zeigt, dass der Trigger auch greift, falls später Client-Policies ergänzt werden.
create policy own_select on public.inbox for select to authenticated using (user_id=auth.uid());
create policy own_insert on public.inbox for insert to authenticated with check (user_id=auth.uid());
create policy own_update on public.inbox for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
