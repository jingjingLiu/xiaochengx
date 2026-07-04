import { Context } from 'egg';

interface ProblemDetails {
  code: string;
  message: string;
  details?: unknown;
  status?: number;
}

export default {
  problem(this: Context, problem: ProblemDetails): never {
    const err = new Error(problem.message) as Error & ProblemDetails;
    err.code = problem.code;
    err.details = problem.details;
    err.status = problem.status || 400;
    throw err;
  },
};
