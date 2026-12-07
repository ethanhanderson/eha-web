import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { UiCopy } from "../content/types.ts";

export type CopyState = "idle" | "copied" | "failed";

const RESET_MS = 1600;

/**
 * The Clipboard API exists only in a secure context (https or localhost), so a plain-http preview, such as the dev
 * server on the tailnet, falls back to the older copy command. It must run in the click's own task.
 */
function copyWithCommand(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  try {
    // oxlint-disable-next-line typescript/no-deprecated -- the only copy path without the Clipboard API.
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard) return copyWithCommand(text);
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies `email` to the clipboard and reports it with a Sonner toast (ui.actions.copied, or ui.actions.copyFailed),
 * so the result is visible on phones too (fixes CAVEATS C22). The state returns to "idle" after ~1.6s.
 * Ensures: never throws; without the Clipboard API it tries the copy command, and "failed" only when that fails too.
 */
export function useCopyEmail(
  email: string,
  ui: UiCopy,
): { copy(): Promise<void>; state: CopyState } {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    const ok = await writeClipboard(email);
    if (ok) toast.success(ui.actions.copied);
    else toast.error(ui.actions.copyFailed);
    setState(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), RESET_MS);
  }, [email, ui.actions.copied, ui.actions.copyFailed]);

  return { copy, state };
}
