import clsx from "clsx";

type FastTableTotalProps = {
  label: string;
  total: number;
};

type FastTableTotalBarProps = FastTableTotalProps & {
  className?: string;
};

export function formatFastTableTotal(label: string, total: number): string {
  return `${label} ${total}`;
}

export function FastTableTotal({ label, total }: FastTableTotalProps) {
  return <span className="fast-table-total">{formatFastTableTotal(label, total)}</span>;
}

export function FastTableTotalBar({ label, total, className }: FastTableTotalBarProps) {
  return (
    <div className={clsx("fast-table-summary", className)}>
      <div className="fast-table-pagination">
        <FastTableTotal label={label} total={total} />
      </div>
    </div>
  );
}
