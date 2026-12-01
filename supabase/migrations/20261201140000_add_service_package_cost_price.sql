-- Store internal cost alongside each package price for gross margin visibility.
alter table public.service_packages
  add column if not exists cost_price numeric(14,2)
  check (cost_price is null or cost_price >= 0);
