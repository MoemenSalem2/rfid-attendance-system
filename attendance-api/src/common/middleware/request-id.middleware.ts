import { randomUUID } from 'crypto';

export function requestIdMiddleware(req: any, res: any, next: () => void) {
  const reqId = randomUUID();
  req.id = reqId;
  res.setHeader('X-Request-ID', reqId);
  next();
}
