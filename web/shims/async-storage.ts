import { drop, dropAll, read, write } from './storage';

export default {
  getItem: async (k: string) => read(k),
  setItem: async (k: string, v: string) => write(k, v),
  removeItem: async (k: string) => drop(k),
  clear: async () => dropAll(),
};
