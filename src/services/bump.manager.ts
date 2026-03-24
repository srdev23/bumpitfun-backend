import { _BUMP } from "./bump/bump";

class BumpManager {
  private bumpInstances: Map<string, _BUMP> = new Map();

  addBump(key: string, bump: _BUMP) {
    this.bumpInstances.set(key, bump);
  }

  getBump(key: string): _BUMP | undefined {
    return this.bumpInstances.get(key);
  }

  removeBump(key: string) {
    this.bumpInstances.delete(key);
  }
}

export const bumpManager = new BumpManager();
