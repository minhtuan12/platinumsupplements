import 'server-only';

export function configured() {
  return Boolean(process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export async function query(table, params = '', options = {}) {
  if (!configured()) throw Object.assign(new Error('Supabase chưa được cấu hình.'), { status: 503 });
  const url = `${process.env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${table}${params}`;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: {
      apikey: key,
      ...(key.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${key}` }),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    console.error('Supabase request failed', new URL(url).hostname, table, response.status);
    throw Object.assign(new Error('Không thể đồng bộ dữ liệu.'), { status: response.status });
  }
  return response.status === 204 ? [] : response.json();
}
