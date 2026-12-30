/**
 * Asigna errores de campo del backend ({ error: { details: [{ field, message }] } })
 * directamente en React Hook Form mediante setError.
 */
export function mapApiErrorsToForm(error, setError) {
  const details = error?.response?.data?.error?.details;

  if (!Array.isArray(details) || details.length === 0 || typeof setError !== 'function') {
    return false;
  }

  let mapped = false;

  for (const item of details) {
    if (item?.field && item?.message) {
      setError(item.field, {
        type: 'server',
        message: item.message,
      });
      mapped = true;
    }
  }

  return mapped;
}
