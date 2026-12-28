import type { BaseRecord, Filter } from 'adminjs';

export interface Prisma8FieldDefinition {
  name: string;
  kind: 'scalar' | 'enum' | 'object' | 'unsupported';
  type: string | { kind: string; codecId?: string; [key: string]: unknown };
  nullable: boolean;
  isId?: boolean;
  isUnique?: boolean;
  isReadOnly?: boolean;
  isList?: boolean;
  relationName?: string;
  relationFromFields?: string[];
  relationToFields?: string[];
  [key: string]: unknown;
}

export interface Prisma8ModelDefinition {
  name: string;
  namespace?: string;
  fields: Record<string, Prisma8FieldDefinition>;
  storage?: { table?: string; [key: string]: unknown };
  uniques?: Array<{ fields: string[] }>;
  [key: string]: unknown;
}

export interface Prisma8Contract {
  target: string;
  provider: string;
  domain: {
    namespaces: Record<
      string,
      {
        models: Record<string, Prisma8ModelDefinition>;
        [key: string]: unknown;
      }
    >;
  };
  storage?: {
    namespaces?: Record<
      string,
      {
        entries?: {
          table?: Record<
            string,
            {
              primaryKey?: { columns: string[] };
            }
          >;
        };
      }
    >;
  };
}

export interface Prisma8Client {
  orm: any;
  runtime: any;
  context: any;
  [key: string]: any;
}

export interface Prisma8Model extends Prisma8ModelDefinition {
  name: string;
  namespace: string;
  primaryKey: string[];
}

export interface Prisma8ResourceConstructor {
  new (args: {
    client: Prisma8Client;
    contract?: Prisma8Contract;
    model: Prisma8Model;
  }): Prisma8Resource;
  isAdapterFor(args: { model?: Prisma8Model; client?: Prisma8Client }): boolean;
}

export interface Prisma8Resource {
  databaseName(): string;
  databaseType(): string;
  id(): string;
  properties(): Array<unknown>;
  property(path: string): unknown | null;
  build(params: Record<string, unknown>): BaseRecord;
  count(filter: unknown): Promise<number>;
  find(filter: unknown, params?: unknown): Promise<Array<unknown>>;
  findOne(id: unknown): Promise<unknown | null>;
  findMany(ids: Array<unknown>): Promise<Array<unknown>>;
  create(params: Record<string, unknown>): Promise<unknown>;
  update(pk: unknown, params: Record<string, unknown>): Promise<unknown>;
  delete(pk: unknown): Promise<void>;
}

export type Prisma8Filter = Filter;
