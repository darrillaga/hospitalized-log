import { Prisma, PrismaClient } from "@prisma/client";
import { writeAuditLog, shouldSkipModel } from "../services/audit-writer.service";

/**
 * Creates a Prisma extension that intercepts all mutations and writes audit logs.
 * Requires a separate base PrismaClient for "before" state queries to avoid recursion.
 */
export function createAuditExtension(basePrisma: PrismaClient) {
  return Prisma.defineExtension({
    query: {
      $allModels: {
        async create({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          const result = await query(args);
          const id = (result as Record<string, unknown>)?.id;
          if (id) {
            writeAuditLog({
              action: "CREATE",
              entityType: model,
              entityId: String(id),
              dataAfter: result,
            });
          }
          return result;
        },

        async update({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          // Fetch the "before" state
          let dataBefore: unknown = null;
          try {
            const delegate = (basePrisma as unknown as Record<string, unknown>)[
              model.charAt(0).toLowerCase() + model.slice(1)
            ] as { findUnique: (a: { where: unknown }) => Promise<unknown> };
            if (delegate?.findUnique) {
              dataBefore = await delegate.findUnique({
                where: args.where,
              });
            }
          } catch {
            // If we can't fetch the before state, continue anyway
          }

          const result = await query(args);
          const id =
            (result as Record<string, unknown>)?.id ??
            (args.where as Record<string, unknown>)?.id;
          if (id) {
            writeAuditLog({
              action: "UPDATE",
              entityType: model,
              entityId: String(id),
              dataBefore,
              dataAfter: result,
            });
          }
          return result;
        },

        async delete({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          // Fetch the "before" state
          let dataBefore: unknown = null;
          try {
            const delegate = (basePrisma as unknown as Record<string, unknown>)[
              model.charAt(0).toLowerCase() + model.slice(1)
            ] as { findUnique: (a: { where: unknown }) => Promise<unknown> };
            if (delegate?.findUnique) {
              dataBefore = await delegate.findUnique({
                where: args.where,
              });
            }
          } catch {
            // If we can't fetch the before state, continue anyway
          }

          const result = await query(args);
          const id =
            (dataBefore as Record<string, unknown>)?.id ??
            (args.where as Record<string, unknown>)?.id;
          if (id) {
            writeAuditLog({
              action: "DELETE",
              entityType: model,
              entityId: String(id),
              dataBefore,
            });
          }
          return result;
        },

        async upsert({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          // Check if the record exists to determine CREATE vs UPDATE
          let existing: unknown = null;
          try {
            const delegate = (basePrisma as unknown as Record<string, unknown>)[
              model.charAt(0).toLowerCase() + model.slice(1)
            ] as { findUnique: (a: { where: unknown }) => Promise<unknown> };
            if (delegate?.findUnique) {
              existing = await delegate.findUnique({
                where: args.where,
              });
            }
          } catch {
            // Continue without knowing the previous state
          }

          const result = await query(args);
          const id = (result as Record<string, unknown>)?.id;
          if (id) {
            writeAuditLog({
              action: existing ? "UPDATE" : "CREATE",
              entityType: model,
              entityId: String(id),
              dataBefore: existing,
              dataAfter: result,
            });
          }
          return result;
        },

        async createMany({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          const result = await query(args);
          const count = (result as { count: number })?.count ?? 0;
          writeAuditLog({
            action: "CREATE",
            entityType: model,
            entityId: `batch:${count}`,
            dataAfter: { count, data: args.data },
          });
          return result;
        },

        async updateMany({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          const result = await query(args);
          const count = (result as { count: number })?.count ?? 0;
          writeAuditLog({
            action: "UPDATE",
            entityType: model,
            entityId: `batch:${count}`,
            dataAfter: { count, where: args.where, data: args.data },
          });
          return result;
        },

        async deleteMany({ model, args, query }) {
          if (shouldSkipModel(model)) return query(args);

          const result = await query(args);
          const count = (result as { count: number })?.count ?? 0;
          writeAuditLog({
            action: "DELETE",
            entityType: model,
            entityId: `batch:${count}`,
            dataBefore: { count, where: args?.where },
          });
          return result;
        },
      },
    },
  });
}
