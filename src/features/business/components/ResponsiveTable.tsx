import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";

// Keep the mobile labels in sync with translated headers and paginated rows.
export default function ResponsiveTable({ className, ...props }: ComponentPropsWithoutRef<"table">) {
  const ref = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    const table = ref.current!;
    function labelRows() {
      const headers = Array.from(table.tHead?.rows[0]?.cells ?? [], (cell) => cell.textContent.trim());
      for (const body of Array.from(table.tBodies)) {
        for (const row of Array.from(body.rows)) {
          Array.from(row.cells).forEach((cell, index) => {
            cell.dataset.label = cell.colSpan === 1 ? (headers[index] ?? "") : " ";
          });
        }
      }
    }
    const media = window.matchMedia("(max-width: 767px)");
    const observer = new MutationObserver(labelRows);
    function sync() {
      observer.disconnect();
      if (media.matches) {
        labelRows();
        observer.observe(table, { subtree: true, childList: true, characterData: true });
      }
    }
    sync();
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);
  return <table ref={ref} {...props} className={"responsive-table " + className} />;
}
