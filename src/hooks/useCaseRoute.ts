import { useCallback, useEffect, useState } from "react";

/** The case study open in the drawer, kept in step with the `#work/<id>` hash (I5). */
export interface CaseRoute {
  openId: string | null;
  open(id: string): void;
  close(): void;
}

const HASH_RE = /^#work\/([a-z0-9-]+)$/;

/** The known study id in the current hash, or null (no hash, another hash, or an unknown id). */
function idFromHash(ids: readonly string[]): string | null {
  const id = HASH_RE.exec(location.hash)?.[1];
  return id !== undefined && ids.includes(id) ? id : null;
}

/**
 * Requires: `ids` are the known case study ids. Ensures: a `#work/<id>` hash at load or on hashchange opens that
 * study; open() sets the hash with history.replaceState (no scroll jump); close() clears it; an unknown id in the
 * hash closes the drawer; it never opens an id outside `ids`.
 */
export function useCaseRoute(ids: readonly string[]): CaseRoute {
  const [openId, setOpenId] = useState<string | null>(() => idFromHash(ids));

  useEffect(() => {
    const onHash = (): void => setOpenId(idFromHash(ids));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [ids]);

  const open = useCallback(
    (id: string): void => {
      if (!ids.includes(id)) return;
      setOpenId(id);
      // replaceState, not location.hash: no scroll jump, no history entry per study, and no hashchange echo.
      if (location.hash !== `#work/${id}`) history.replaceState(null, "", `#work/${id}`);
    },
    [ids],
  );

  const close = useCallback((): void => {
    setOpenId(null);
    if (HASH_RE.test(location.hash)) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }, []);

  return { openId, open, close };
}
