/**
 * The content index.
 *
 * Environments are JSON and nothing else. This file is the only place that
 * knows how many there are or what order they come in, and it is the only
 * thing that has to change when a new one is written.
 */

import type { EnvironmentSpec } from '../engine/schema';

import e001 from './environments/001.json';
import e002 from './environments/002.json';
import e003 from './environments/003.json';
import e004 from './environments/004.json';
import e005 from './environments/005.json';
import e006 from './environments/006.json';
import e007 from './environments/007.json';
import e008 from './environments/008.json';
import e009 from './environments/009.json';
import e010 from './environments/010.json';
import e011 from './environments/011.json';
import e012 from './environments/012.json';
import e013 from './environments/013.json';
import e014 from './environments/014.json';
import e015 from './environments/015.json';
import e016 from './environments/016.json';
import e017 from './environments/017.json';
import e018 from './environments/018.json';
import e019 from './environments/019.json';
import e020 from './environments/020.json';
import e021 from './environments/021.json';

const raw = [
  e001, e002, e003, e004, e005, e006, e007, e008, e009, e010, e011,
  e012, e013, e014, e015, e016, e017, e018, e019, e020, e021,
];

export const ENVIRONMENTS: readonly EnvironmentSpec[] = raw as unknown as EnvironmentSpec[];

export function environmentAt(index: number): EnvironmentSpec | undefined {
  return ENVIRONMENTS[index];
}

export function indexOfEnvironment(id: string): number {
  return ENVIRONMENTS.findIndex((e) => e.id === id);
}
