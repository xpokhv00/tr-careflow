import { isAxiosError } from 'axios';

type ValidationErrorBody = {
  errors: Record<string, Array<string>>;
};

type MessageErrorBody = {
  error: string;
};

export function getApiErrorMessages(error: unknown): Array<string> {
  if (!isAxiosError(error)) {
    return [];
  }
  const body: unknown = error.response?.data;
  if (isValidationErrorBody(body)) {
    return Object.values(body.errors).flat();
  }
  return isMessageErrorBody(body) ? [body.error] : [];
}

export function getApiErrorLockHolder(error: unknown): string | undefined {
  if (!isAxiosError(error)) {
    return undefined;
  }
  const body: unknown = error.response?.data;
  return isRecord(body) && typeof body.holder === 'string'
    ? body.holder
    : undefined;
}

function isValidationErrorBody(body: unknown): body is ValidationErrorBody {
  if (!isRecord(body) || !isRecord(body.errors)) {
    return false;
  }
  return Object.values(body.errors).every(
    (messages) =>
      Array.isArray(messages) &&
      messages.every((message) => typeof message === 'string')
  );
}

function isMessageErrorBody(body: unknown): body is MessageErrorBody {
  return isRecord(body) && typeof body.error === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
