import type { Row } from "@tanstack/react-table";

type Props<T> = {
  row: Row<T>;
  indentSize: number;
  lastChildByParent: ReadonlyMap<string, string>;
};

export function FastTableTreeLines<T>({ row, indentSize, lastChildByParent }: Props<T>) {
  const hasChildren = lastChildByParent.has(row.id);
  if (row.parentId == null && !hasChildren) return null;

  return (
    <span className="fast-table-tree-lines" aria-hidden>
      {row.getParentRows().map((ancestor) => {
        // Продолжаем линию предка только до его последнего видимого соседа.
        if (ancestor.parentId == null || lastChildByParent.get(ancestor.parentId) === ancestor.id) {
          return null;
        }
        return (
          <span
            key={ancestor.id}
            className="fast-table-tree-guide"
            style={{ left: (ancestor.depth - 1) * indentSize }}
          />
        );
      })}
      {row.parentId != null && (
        <span
          className="fast-table-tree-branch"
          data-expandable={row.getCanExpand() || undefined}
          data-last={lastChildByParent.get(row.parentId) === row.id || undefined}
          style={{ left: (row.depth - 1) * indentSize, width: indentSize }}
        />
      )}
      {hasChildren && (
        <span className="fast-table-tree-stem" style={{ left: row.depth * indentSize }} />
      )}
    </span>
  );
}
