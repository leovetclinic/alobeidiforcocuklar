"use client";
import { useEffect } from "react";

// Cosmetic shortcut handling only. This does not protect secrets or hide downloaded source.
export function SourceShortcutGuard() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const sourceKey = event.code === "KeyU" || event.key.toLowerCase() === "u";
      const modifier = (event.ctrlKey && !event.altKey) || event.metaKey;
      if (!sourceKey || !modifier || event.shiftKey) return;
      // Preserve underline in editable rich-text documents.
      if (event.target instanceof HTMLElement && event.target.isContentEditable) return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, []);
  return null;
}
