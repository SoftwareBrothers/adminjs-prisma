import { Prisma8Database } from './Database.js';
import { Prisma8Resource } from './Resource.js';
import {
  getPrisma8ModelByName,
  getPrisma8Models,
} from './utils/get-model-by-name.js';
import type { Prisma8Client, Prisma8Contract, Prisma8Model } from './types.js';

const SUPPORTED_TARGETS = ['postgres', 'mysql'];

export interface Prisma8DatabaseInstance {
  resources(): Array<Prisma8Resource>;
}

export interface Prisma8DatabaseConstructor {
  new (args: { client: Prisma8Client }): Prisma8DatabaseInstance;
  isAdapterFor(args: { client?: Prisma8Client }): boolean;
}

export interface Prisma8ResourceConstructor {
  new (args: { client: Prisma8Client; model: Prisma8Model }): Prisma8Resource;
  isAdapterFor(args: { model?: Prisma8Model; client?: Prisma8Client }): boolean;
}

export interface Prisma8Adapter {
  Database: Prisma8DatabaseConstructor;
  Resource: Prisma8ResourceConstructor;
  getModelByName(name: string, namespace?: string): Prisma8Model;
}

export const createPrisma8Adapter = (
  contract: Prisma8Contract,
): Prisma8Adapter => {
  if (!SUPPORTED_TARGETS.includes(contract.target)) {
    throw new Error(
      `Prisma 8 AdminJS adapter does not support "${contract.target}"`,
    );
  }

  const models = getPrisma8Models(contract);

  class BoundDatabase extends Prisma8Database {
    constructor(args: { client: Prisma8Client }) {
      super({ ...args, contract, models });
    }
  }

  class BoundResource extends Prisma8Resource {
    constructor(args: { client: Prisma8Client; model: Prisma8Model }) {
      super({ ...args, contract });
    }
  }

  return {
    Database: BoundDatabase,
    Resource: BoundResource,
    getModelByName: (name: string, namespace?: string) =>
      getPrisma8ModelByName(contract, name, namespace),
  };
};

export { Prisma8Database } from './Database.js';
export { Prisma8Resource } from './Resource.js';
export {
  getPrisma8ModelByName,
  getPrisma8Models,
} from './utils/get-model-by-name.js';
export type {
  Prisma8Client,
  Prisma8Contract,
  Prisma8FieldDefinition,
  Prisma8Model,
} from './types.js';
