// In-memory store for rate limiting. 
// Key: string (email or user ID)
// Value: { count: number, resetTime: number }
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(identifier: string, limit: number, windowMs: number) {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);

  // If no record exists, create one and allow the request
  if (!record) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs });
    return { success: true };
  }

  // If the time window has passed, reset the count
  if (now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs });
    return { success: true };
  }

  // If the count exceeds the limit within the time window, block the request
  if (record.count >= limit) {
    return { success: false };
  }

  // Otherwise, increment the count and allow the request
  record.count += 1;
  return { success: true };
}