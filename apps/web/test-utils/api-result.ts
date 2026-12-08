export function apiData<T>(data: T, status = 200) {
  return { data, response: new Response(null, { status }) };
}

export function apiFailure(status: number, code: string, details: Record<string, unknown> = {}) {
  return { error: { code, details }, response: new Response(null, { status }) };
}
