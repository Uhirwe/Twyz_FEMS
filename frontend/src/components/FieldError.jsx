export function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
      {error}
    </p>
  );
}

export function fieldClass(hasError) {
  return hasError ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : '';
}
