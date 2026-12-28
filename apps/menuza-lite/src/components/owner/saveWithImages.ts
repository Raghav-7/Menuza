import type { ImageKind, MenuzaApi } from '../../services/api';
import type { ImageChange } from '../ImagePicker';

type PutImage = (kind: ImageKind, change: ImageChange, savedPath: string | null) => Promise<string | null>;

/**
 * Uploads new pictures, saves the record, and only then deletes the replaced ones, so the record
 * never points at a missing file. If anything fails, the new uploads are deleted again.
 */
export async function saveWithImages<T>(api: MenuzaApi, businessId: string, save: (put: PutImage) => Promise<T>): Promise<T> {
  const added: string[] = [];
  const replaced: string[] = [];
  const removeAll = (paths: string[]) => Promise.allSettled(paths.map((path) => api.images.remove(path)));
  try {
    const result = await save(async (kind, change, savedPath) => {
      if (change === undefined) return savedPath;
      const path = change && (await api.images.upload(businessId, kind, change));
      if (path) added.push(path);
      if (savedPath) replaced.push(savedPath);
      return path;
    });
    void removeAll(replaced);
    return result;
  } catch (cause) {
    await removeAll(added);
    throw cause;
  }
}
