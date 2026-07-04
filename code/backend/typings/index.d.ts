import 'egg';

declare module 'egg' {
  interface Application {
    model: any;
    Sequelize: any;
    jwt: any;
  }

  interface Context {
    problem(problem: { code: string; message: string; details?: unknown; status?: number }): never;
  }

  interface IModel {
    [key: string]: any;
  }

  interface IService {
    [key: string]: any;
  }
}
