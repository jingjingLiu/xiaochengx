import { Context } from 'egg';

type Next = () => Promise<unknown>;

export default function errorHandler() {
  return async (ctx: Context, next: Next) => {
    try {
      await next();
    } catch (error) {
      const err = error as Error & { code?: string; status?: number; details?: unknown };
      ctx.status = err.status || 500;
      ctx.body = {
        code: err.code || 'INTERNAL_SERVER_ERROR',
        message: err.status ? err.message : '服务器内部错误',
        details: err.details || null,
      };
      ctx.app.emit('error', err, ctx);
    }
  };
}
