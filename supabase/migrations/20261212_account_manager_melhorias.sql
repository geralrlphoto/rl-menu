-- Melhoramentos sugeridos pela conversa ACCOUNT MANAGER (secção em /account-manager)
create table if not exists public.account_manager_melhorias (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  area text not null,
  titulo text not null unique,
  porque text not null,
  como text not null,
  impacto text not null default 'medio' check (impacto in ('alto','medio','baixo')),
  esforco text not null default 'medio' check (esforco in ('pequeno','medio','grande')),
  estado text not null default 'sugerida' check (estado in ('sugerida','aceite','em_curso','feita','recusada')),
  estado_em timestamptz not null default now(),
  nota text,
  nota_em timestamptz
);
alter table public.account_manager_melhorias enable row level security;
revoke all on public.account_manager_melhorias from anon, authenticated;
