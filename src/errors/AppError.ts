export abstract class AppError extends Error {
  abstract readonly code: string;
}

export class StorageQuotaExceededError extends AppError {
  readonly code = "storage/quota-exceeded";
}

export class StorageUnknownError extends AppError {
  readonly code = "storage/unknown";
}

export class ImportValidationError extends AppError {
  readonly code = "import/invalid-format";
}

export class ImportTooLargeError extends AppError {
  readonly code = "import/too-large";
}
