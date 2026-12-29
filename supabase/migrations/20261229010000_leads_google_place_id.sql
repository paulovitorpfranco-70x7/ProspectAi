-- O código já usa esta coluna, mas nenhuma migration a criava: um banco novo
-- ficava incompleto. Onde ela já existe, nada muda.
alter table public.leads
  add column if not exists google_place_id text null;
