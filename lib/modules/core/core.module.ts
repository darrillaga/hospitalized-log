// Core module - shared infrastructure for all modules

// Types
export type {
  CommandContext,
  AuthenticatedContext,
  PatientContext,
  AuthenticatedUser,
  PatientAccess,
} from "./types/context";

// Errors
export {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalError,
} from "./errors";

// Handlers
export { handleCommand, handleCommandWithParams } from "./handlers/command-handler";
