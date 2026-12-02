import { createClient } from '@supabase/supabase-js'

/**
 * Cliente Supabase para as páginas de admin que leem dados no browser
 * (CRM, finanças, cartões do /photo).
 *
 * Não fala diretamente com o Supabase: cada pedido vai para /api/sb, que
 * confirma o cookie rl_auth e só depois o reencaminha com a chave de serviço.
 * Assim as tabelas sensíveis podem ficar trancadas para a chave pública.
 * Desde 2026-12-02. Ver app/api/sb/[...path]/route.ts (lista de tabelas).
 */
const BASE = 'https://rl-proxy.invalid'

export const supabase = createClient(BASE, 'rl-proxy', {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: {
    fetch: (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      return fetch(url.replace(BASE, '/api/sb'), { ...init, credentials: 'same-origin' })
    },
  },
})
