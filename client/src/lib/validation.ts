export function validateRequired(fields: Record<string, any>, requiredFields: string[]): Record<string, boolean> {
  const errors: Record<string, boolean> = {};
  for (const key of requiredFields) {
    const v = fields[key];
    errors[key] = v === undefined || v === null || v === '' || v === 0 || (Array.isArray(v) && v.length === 0);
  }
  return errors;
}

export function hasErrors(errors: Record<string, boolean>): boolean {
  return Object.values(errors).some(Boolean);
}

export function fieldClass(hasError: boolean, baseClass = '') {
  return `${baseClass} ${hasError ? 'border-red-500 bg-red-50 ring-1 ring-red-200' : 'border-gray-300'}`;
}
