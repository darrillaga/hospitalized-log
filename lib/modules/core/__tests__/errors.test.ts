import { describe, it, expect } from "vitest";
import {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalError,
} from "../errors";

describe("AppError", () => {
  it("has default status 500", () => {
    const err = new AppError("Something broke");
    expect(err.statusCode).toBe(500);
    expect(err.message).toBe("Something broke");
    expect(err.code).toBeUndefined();
  });

  it("accepts custom status and code", () => {
    const err = new AppError("Custom", 418, "TEAPOT");
    expect(err.statusCode).toBe(418);
    expect(err.code).toBe("TEAPOT");
  });

  it("is an instance of Error", () => {
    expect(new AppError("x")).toBeInstanceOf(Error);
  });
});

describe("ValidationError", () => {
  it("has status 400 and default message", () => {
    const err = new ValidationError();
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe("Validation failed");
    expect(err.code).toBe("VALIDATION_ERROR");
  });

  it("accepts a custom message", () => {
    const err = new ValidationError("Bad input");
    expect(err.message).toBe("Bad input");
    expect(err.statusCode).toBe(400);
  });

  it("is an instance of Error and AppError", () => {
    const err = new ValidationError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});

describe("UnauthorizedError", () => {
  it("has status 401 and default message", () => {
    const err = new UnauthorizedError();
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe("Unauthorized");
    expect(err.code).toBe("UNAUTHORIZED");
  });

  it("accepts a custom message", () => {
    expect(new UnauthorizedError("No token").message).toBe("No token");
  });

  it("is an instance of Error and AppError", () => {
    const err = new UnauthorizedError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});

describe("ForbiddenError", () => {
  it("has status 403 and default message", () => {
    const err = new ForbiddenError();
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe("Access denied");
    expect(err.code).toBe("FORBIDDEN");
  });

  it("accepts a custom message", () => {
    expect(new ForbiddenError("Nope").message).toBe("Nope");
  });

  it("is an instance of Error and AppError", () => {
    const err = new ForbiddenError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});

describe("NotFoundError", () => {
  it("has status 404 and default message", () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe("Not found");
    expect(err.code).toBe("NOT_FOUND");
  });

  it("accepts a custom message", () => {
    expect(new NotFoundError("Missing").message).toBe("Missing");
  });

  it("is an instance of Error and AppError", () => {
    const err = new NotFoundError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});

describe("ConflictError", () => {
  it("has status 409 and default message", () => {
    const err = new ConflictError();
    expect(err.statusCode).toBe(409);
    expect(err.message).toBe("Resource conflict");
    expect(err.code).toBe("CONFLICT");
  });

  it("accepts a custom message", () => {
    expect(new ConflictError("Duplicate").message).toBe("Duplicate");
  });

  it("is an instance of Error and AppError", () => {
    const err = new ConflictError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});

describe("RateLimitError", () => {
  it("has status 429 and default message", () => {
    const err = new RateLimitError();
    expect(err.statusCode).toBe(429);
    expect(err.message).toBe("Too many requests");
    expect(err.code).toBe("RATE_LIMIT");
  });

  it("accepts a custom message", () => {
    expect(new RateLimitError("Slow down").message).toBe("Slow down");
  });

  it("is an instance of Error and AppError", () => {
    const err = new RateLimitError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});

describe("InternalError", () => {
  it("has status 500 and default message", () => {
    const err = new InternalError();
    expect(err.statusCode).toBe(500);
    expect(err.message).toBe("Internal server error");
    expect(err.code).toBe("INTERNAL_ERROR");
  });

  it("accepts a custom message", () => {
    expect(new InternalError("DB crashed").message).toBe("DB crashed");
  });

  it("is an instance of Error and AppError", () => {
    const err = new InternalError();
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });
});
