// Emails escritos à mão: validar o formato e apanhar enganos no domínio (gmail.vcom, hotmial.com).
const CONHECIDOS = ['gmail.com', 'hotmail.com', 'hotmail.pt', 'outlook.com', 'outlook.pt', 'live.com', 'live.com.pt',
  'sapo.pt', 'icloud.com', 'yahoo.com', 'msn.com', 'netcabo.pt', 'me.com', 'mail.com', 'iol.pt', 'ymail.com', 'aol.com']
const SUGERIR = CONHECIDOS.slice(0, 11)

export function emailValido(email: string): boolean {
  return /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(email.trim()) && !/\.\.|@\.|\.@/.test(email)
}

// Distância de edição, com a troca de duas letras seguidas a contar como um só engano
function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i ? (j ? 0 : i) : j))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c)
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}

/** Email corrigido quando o domínio parece um engano, ou null. */
export function sugestaoEmail(email: string): string | null {
  const m = email.trim().match(/^([^\s@]+)@([^\s@]+)$/)
  if (!m) return null
  const dominio = m[2].toLowerCase()
  if (CONHECIDOS.includes(dominio)) return null
  let melhor: string | null = null, menor = 3
  for (const c of SUGERIR) {
    const x = distancia(dominio, c)
    if (x < menor && x <= (c.length > 8 ? 2 : 1)) { menor = x; melhor = c }
  }
  return melhor ? `${m[1]}@${melhor}` : null
}
