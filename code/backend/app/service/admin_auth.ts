import { Service } from 'egg';
import bcrypt from 'bcryptjs';

export default class AdminAuthService extends Service {
  async login(username: string, password: string) {
    const admin = await this.ctx.model.AdminUser.findOne({ where: { username } });
    if (!admin) {
      this.ctx.problem({ code: 'INVALID_CREDENTIALS', message: '账号或密码错误', status: 401 });
    }
    const ok = await bcrypt.compare(password, admin.get('passwordHash'));
    if (!ok) {
      this.ctx.problem({ code: 'INVALID_CREDENTIALS', message: '账号或密码错误', status: 401 });
    }
    const token = this.app.jwt.sign({ id: admin.get('id'), username }, this.app.config.jwt.secret, { expiresIn: '7d' });
    return { token, admin: { id: admin.get('id'), username } };
  }

  async changePassword(adminId: string, oldPassword: string, newPassword: string) {
    const admin = await this.ctx.model.AdminUser.findByPk(adminId);
    if (!admin) {
      this.ctx.problem({ code: 'NOT_FOUND', message: '管理员不存在', status: 404 });
    }
    const ok = await bcrypt.compare(oldPassword, admin.get('passwordHash'));
    if (!ok) {
      this.ctx.problem({ code: 'INVALID_PASSWORD', message: '原密码错误', status: 400 });
    }
    await admin.update({ passwordHash: await bcrypt.hash(newPassword, 10) });
  }
}
