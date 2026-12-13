// The occasion a visitor picked on an occasion page ("Foto de formatura"), carried through sign-up so the studio
// opens with it already in the order. Kept for this tab only, and used once.
const KEY = 'retratto.ocasiao'

export function rememberOccasion(occasion: string) {
  sessionStorage.setItem(KEY, occasion)
}

export function wantedOccasion(): string | null {
  return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(KEY)
}

export function forgetWantedOccasion() {
  sessionStorage.removeItem(KEY)
}
