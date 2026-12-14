/**
 * Published preview versions: data/previews/<draft>/<version>/. Each build goes to a staging folder
 * and only becomes a version when it passes, so the iframe never sees half a bundle.
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const VERSION = /^v\d+-[a-f0-9]{6}$/;

export class PreviewStore {
  private readonly root: string;

  constructor(root: string) {
    this.root = root;
  }

  stagingDir(draftId: string): string {
    return path.join(this.root, draftId, `.staging-${randomBytes(4).toString('hex')}`);
  }

  versionDir(draftId: string, version: string): string | null {
    return VERSION.test(version) ? path.join(this.root, draftId, version) : null;
  }

  /**
   * Turns the staging folder into a version and removes the previous ones, except those in `keep`
   * (the version delivered to Beam). Returns the new version.
   */
  async publish(draftId: string, stagingDir: string, keep: string[] = []): Promise<string> {
    const version = `v${Date.now()}-${randomBytes(3).toString('hex')}`;
    const target = path.join(this.root, draftId, version);
    await mkdir(path.dirname(target), { recursive: true });
    await rename(stagingDir, target);
    await this.prune(draftId, [version, ...keep]);
    return version;
  }

  exists(draftId: string, version: string): boolean {
    const directory = this.versionDir(draftId, version);
    return directory !== null && existsSync(directory);
  }

  /** Removes leftover staging folders (failed build, restart midway). */
  async discard(stagingDir: string): Promise<void> {
    await rm(stagingDir, { recursive: true, force: true });
  }

  /** Removes the versions not in `keep` and leftover staging folders. */
  async prune(draftId: string, keep: string[]): Promise<void> {
    const directory = path.join(this.root, draftId);
    const entries = await readdir(directory).catch(() => [] as string[]);
    await Promise.all(
      entries
        .filter((entry) => !keep.includes(entry) && (VERSION.test(entry) || entry.startsWith('.staging-')))
        .map((entry) => rm(path.join(directory, entry), { recursive: true, force: true })),
    );
  }
}
