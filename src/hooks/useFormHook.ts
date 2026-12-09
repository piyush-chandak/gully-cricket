import { useCallback, useState } from 'react';

export interface FieldRule<T> {
  required?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  validate?: (value: T[keyof T], values: T) => string | undefined;
}

export type ValidationSchema<T> = Partial<{
  [K in keyof T]: FieldRule<T>;
}>;

export function useFormHook<T extends Record<string, unknown>>(
  initialValues: T,
  schema: ValidationSchema<T> = {}
) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  const validateField = useCallback(
    <K extends keyof T>(field: K, value: T[K], allValues: T): string | undefined => {
      const rule = schema[field];
      if (!rule) return undefined;

      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (rule.required && !trimmed) return rule.required;
        if (rule.maxLength !== undefined && value.length > rule.maxLength) {
          return `Max ${rule.maxLength} characters`;
        }
        if (rule.min !== undefined || rule.max !== undefined) {
          const num = Number(trimmed);
          if (Number.isNaN(num)) return 'Enter a valid number';
          if (rule.min !== undefined && num < rule.min) return `Min ${rule.min}`;
          if (rule.max !== undefined && num > rule.max) return `Max ${rule.max}`;
        }
      }

      if (rule.validate) {
        return rule.validate(value, allValues);
      }
      return undefined;
    },
    [schema]
  );

  const setField = useCallback(
    <K extends keyof T>(field: K, value: T[K]) => {
      setValues((prev) => {
        const next = { ...prev, [field]: value };
        const err = validateField(field, value, next);
        setErrors((prevErr) => {
          if (prevErr[field] === err) return prevErr;
          return { ...prevErr, [field]: err };
        });
        return next;
      });
    },
    [validateField]
  );

  const validateAll = useCallback((): boolean => {
    const nextErrors: Partial<Record<keyof T, string>> = {};
    let valid = true;

    (Object.keys(schema) as Array<keyof T>).forEach((field) => {
      const err = validateField(field, values[field], values);
      if (err) {
        nextErrors[field] = err;
        valid = false;
      }
    });

    setErrors(nextErrors);
    return valid;
  }, [schema, validateField, values]);

  const reset = useCallback(
    (nextValues?: T) => {
      setValues(nextValues ?? initialValues);
      setErrors({});
    },
    [initialValues]
  );

  return {
    values,
    errors,
    setField,
    setErrors,
    validateAll,
    reset,
  };
}
