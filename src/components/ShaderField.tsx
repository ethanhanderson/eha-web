import { useRef } from "react";
import type { FieldName } from "../shader/fields.ts";
import { mountFields } from "../shader/mount.ts";
import { useInteraction } from "../hooks/useInteraction.ts";

/**
 * A decorative shader field: renders `[data-field]` and mounts it with src/shader/mount.ts on mount (I2, I3: still
 * frame under reduced motion), disposing it on unmount. Optional `mask="corner"` fades it toward the text corner.
 */
export function ShaderField({
  field,
  className,
  mask,
}: {
  field: FieldName;
  className?: string;
  mask?: "corner";
}) {
  // mountFields mounts every [data-field] inside its root, so each field gets a layout-neutral wrapper of its own.
  const host = useRef<HTMLDivElement>(null);
  useInteraction(host, mountFields);
  return (
    <div className="contents" ref={host}>
      <div data-field={field} data-mask={mask} className={className} />
    </div>
  );
}
