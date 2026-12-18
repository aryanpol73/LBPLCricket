/** Function refusals carry their useful message in the HTTP response, not error.message. */
export async function authFunctionError(
  result: { data?: unknown; error?: unknown },
  fallback: string,
): Promise<string | null> {
  const message = (value: unknown): string | null => {
    if (!value || typeof value !== "object") return null;
    const error = (value as { error?: unknown }).error;
    return typeof error === "string" && error.trim() ? error : null;
  };

  const dataMessage = message(result.data);
  if (dataMessage) return dataMessage;
  if (!result.error) return null;

  const error = result.error as { context?: Response; message?: string };
  try {
    if (error.context && typeof error.context.clone === "function") {
      const responseMessage = message(await error.context.clone().json());
      if (responseMessage) return responseMessage;
    }
  } catch {
    // A network/proxy failure may not contain JSON. Keep the form usable.
  }
  return error.message || fallback;
}