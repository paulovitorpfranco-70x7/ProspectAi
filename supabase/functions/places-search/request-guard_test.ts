import { isLoggedIn, isValidSearch } from './request-guard.ts';

function assertEquals(actual: unknown, expected: unknown): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

Deno.test('refuses a request without a token, without asking Supabase', async () => {
  let calls = 0;
  const fetchUser = () => {
    calls += 1;
    return Promise.resolve({ ok: true });
  };

  assertEquals(await isLoggedIn(null, 'https://x.test', 'anon', fetchUser), false);
  assertEquals(await isLoggedIn('Basic abc', 'https://x.test', 'anon', fetchUser), false);
  assertEquals(calls, 0);
});

Deno.test('accepts only a token that Supabase recognizes as a user', async () => {
  const answer = (ok: boolean) => () => Promise.resolve({ ok });

  assertEquals(await isLoggedIn('Bearer user', 'https://x.test', 'anon', answer(true)), true);
  assertEquals(await isLoggedIn('Bearer anon', 'https://x.test', 'anon', answer(false)), false);
});

Deno.test('accepts only known sectors and a plausible city', () => {
  const sectors = ['Advocacia'];

  assertEquals(isValidSearch({ sector: 'Advocacia', city: 'Niterói' }, sectors), true);
  assertEquals(isValidSearch({ sector: 'qualquer busca', city: 'Niterói' }, sectors), false);
  assertEquals(isValidSearch({ sector: 'Advocacia', city: '' }, sectors), false);
  assertEquals(isValidSearch({ sector: 'Advocacia', city: 'x'.repeat(81) }, sectors), false);
  assertEquals(isValidSearch(null, sectors), false);
});
