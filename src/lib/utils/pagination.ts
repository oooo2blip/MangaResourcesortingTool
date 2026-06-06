import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export async function paginate<T>(
  model: {
    findMany: (args: unknown) => Promise<T[]>;
    count: (args: unknown) => Promise<number>;
  },
  args: {
    where?: Prisma.JsonObject;
    include?: Prisma.JsonObject;
    orderBy?: Prisma.JsonObject | Prisma.JsonObject[];
  },
  page: number,
  limit: number
): Promise<PaginatedResult<T>> {
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    model.findMany({ ...args, skip, take: limit }) as Promise<T[]>,
    model.count({ where: args.where }) as Promise<number>,
  ]);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export function buildPaginationArgs(page: number, limit: number) {
  return {
    skip: (page - 1) * limit,
    take: limit,
  };
}
