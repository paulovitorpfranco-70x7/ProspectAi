type FetchLike = (url: string, init: RequestInit) => Promise<{ readonly ok: boolean }>;

/**
 * Confere no Supabase se o token é de alguém que fez login.
 *
 * `verify_jwt` sozinho não basta: a chave pública do site também é um JWT válido
 * e passaria. Sem esta conferência, qualquer pessoa gastaria a cota do Google.
 */
export async function isLoggedIn(
  authorization: string | null,
  supabaseUrl: string,
  anonKey: string,
  fetchUser: FetchLike = fetch,
): Promise<boolean> {
  if (!authorization?.startsWith('Bearer ')) {
    return false;
  }

  const response = await fetchUser(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: { Authorization: authorization, apikey: anonKey },
  });

  return response.ok;
}

export function isValidSearch(
  value: unknown,
  sectors: readonly string[],
): value is { readonly sector: string; readonly city: string } {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const { sector, city } = value as Record<string, unknown>;
  return (
    typeof sector === 'string' &&
    sectors.includes(sector) &&
    typeof city === 'string' &&
    city.trim().length >= 2 &&
    city.length <= 80
  );
}
