/* eslint-disable class-methods-use-this */
import { BaseProperty, PropertyType } from 'adminjs';

import type { Prisma8FieldDefinition, Prisma8Model } from './types.js';

const getPropertyType = (field: Prisma8FieldDefinition): PropertyType => {
  if (typeof field.type === 'string') {
    if (field.kind === 'enum') return 'string';
    if (
      /(int|float|double|decimal|numeric|real)/.test(field.type.toLowerCase())
    )
      return 'number';
    if (field.type.toLowerCase().includes('bool')) return 'boolean';
    if (/(date|datetime|timestamp)/.test(field.type.toLowerCase()))
      return 'datetime';
    return 'string';
  }

  if (field.type.kind === 'enum') return 'string';

  const codecId = String(field.type.codecId ?? '').toLowerCase();

  if (codecId.includes('bool')) return 'boolean';
  if (codecId.includes('json')) return 'mixed';
  if (codecId.includes('date')) return 'date';
  if (codecId.includes('timestamp') || codecId.includes('datetime'))
    return 'datetime';
  if (/(int|float|double|decimal|numeric|real)/.test(codecId)) return 'number';

  return 'string';
};

export class Prisma8Property extends BaseProperty {
  public column: Prisma8FieldDefinition;

  protected model: Prisma8Model;

  protected propertyName: string;

  protected columnPosition: number;

  constructor(
    name: string,
    column: Prisma8FieldDefinition,
    model: Prisma8Model,
    columnPosition = 0,
  ) {
    super({ path: name });
    this.propertyName = name;
    this.column = column;
    this.model = model;
    this.columnPosition = columnPosition;
  }

  public isEditable(): boolean {
    return !this.isId();
  }

  public isId(): boolean {
    return this.model.primaryKey.includes(this.name());
  }

  public name(): string {
    return this.propertyName;
  }

  public isRequired(): boolean {
    return !this.column.nullable;
  }

  public isSortable(): boolean {
    return this.type() !== 'mixed';
  }

  public reference(): string | null {
    return null;
  }

  public referencedColumnName(): string | null {
    return null;
  }

  public foreignColumnName(): string | null {
    return null;
  }

  public availableValues(): Array<string> | null {
    return null;
  }

  public position(): number {
    return this.columnPosition;
  }

  public isEnum(): boolean {
    return (
      typeof this.column.type !== 'string' && this.column.type.kind === 'enum'
    );
  }

  public isArray(): boolean {
    return Boolean(this.column.many);
  }

  public type(): PropertyType {
    return getPropertyType(this.column);
  }
}
