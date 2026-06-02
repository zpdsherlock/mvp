const ACCESS_KEY = 'beeflix_access_token'

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY)
}

export function setAccessToken(token: string) {
  localStorage.setItem(ACCESS_KEY, token)
}

export function clearAccessToken() {
  localStorage.removeItem(ACCESS_KEY)
}
