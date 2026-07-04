import { Application } from 'egg';
import bcrypt from 'bcryptjs';

export default class AppBootHook {
  private readonly app: Application;

  constructor(app: Application) {
    this.app = app;
  }

  async didReady() {
    await this.app.model.sync();
    const adminCount = await this.app.model.AdminUser.count();
    if (adminCount === 0) {
      await this.app.model.AdminUser.create({
        username: process.env.ADMIN_USERNAME || 'admin',
        passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123456', 10),
      });
      this.app.logger.warn('Seeded default admin: admin / Admin@123456');
    }
  }
}
