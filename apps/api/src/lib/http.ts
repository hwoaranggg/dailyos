import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError, type ZodType } from "zod";

export const asyncHandler = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => void handler(req, res, next).catch(next);

export const parseBody = <T>(schema: ZodType<T>, req: Request): T => schema.parse(req.body);

export const parseQuery = <T>(schema: ZodType<T>, req: Request): T => schema.parse(req.query);

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "Validation failed", details: error.issues });
    return;
  }
  if (error instanceof Error && error.name === "CastError") {
    res.status(400).json({ error: "Invalid resource id" });
    return;
  }
  if (error instanceof Error && "code" in error && error.code === 11000) {
    res.status(409).json({ error: "Resource already exists" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
}
