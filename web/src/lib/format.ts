export function creditsLabel(n: number) {
  if (n <= 0) return 'Sem créditos'
  return `${n} ${n === 1 ? 'crédito' : 'créditos'}`
}

export function expiresLabel(expiresAt: string) {
  const hours = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 3_600_000)
  if (hours < 1) return 'Esta foto será apagada em menos de 1 hora'
  return `Esta foto será apagada em ${hours} ${hours === 1 ? 'hora' : 'horas'}`
}
