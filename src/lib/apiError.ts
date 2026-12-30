export type ApiErrorBody = { error?: string; message?: string };

/** Read the backend error text from an unknown thrown value. */
export function getErrorMessage(err: unknown, fallback: string): string {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}
