import { ValidationPipe } from '@nestjs/common';
import { ValidateBy, ValidationOptions, buildMessage } from 'class-validator';

export function createValidationPipe() {
  return new ValidationPipe({ whitelist: true, transform: true });
}

export function IsIntegerLike(validationOptions?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isIntegerLike',
      validator: {
        validate: (value: unknown) =>
          (typeof value === 'number' && Number.isInteger(value)) ||
          (typeof value === 'string' && /^\s*-?\d+\s*$/.test(value)),
        defaultMessage: buildMessage(
          (eachPrefix) => `${eachPrefix}$property deve ser um número inteiro.`,
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}

export function omitUndefined<T extends object>(data: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

const FOREIGN_KEY_VIOLATION = '23503';

export function isForeignKeyViolation(error: unknown): boolean {
  const err = error as { code?: unknown; cause?: { code?: unknown } } | null;
  return (
    err?.code === FOREIGN_KEY_VIOLATION ||
    err?.cause?.code === FOREIGN_KEY_VIOLATION
  );
}
