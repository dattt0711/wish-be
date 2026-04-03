import { Request, Response, NextFunction, RequestHandler } from "express";

// Standard response format
export function success<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ success: true, data });
}

export function error(res: Response, message: string, status = 500) {
  return res.status(status).json({ success: false, error: message });
}

// Async wrapper to catch errors and forward to error handler
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Global error handler middleware
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error(err.stack);
  return error(res, err.message || "Internal server error", 500);
}
