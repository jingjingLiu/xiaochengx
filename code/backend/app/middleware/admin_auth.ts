import { Context } from 'egg';

type Next = () => Promise<unknown>;

export default function adminAuth() {
  return async (ctx: Context, next: Next) => {
    const token = ctx.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) {
      ctx.problem({ code: 'UNAUTHORIZED', message: '请先登录后台', status: 401 });
    }
    try {
      ctx.state.admin = ctx.app.jwt.verify(token, ctx.app.config.jwt.secret);
    } catch {
      ctx.problem({ code: 'UNAUTHORIZED', message: '登录状态已失效', status: 401 });
    }
    await next();
  };
}
