import { Icon } from "@/components/ui/icon";

type FoldProps = {
  label: string;
  open?: boolean;
  children: React.ReactNode;
};

/** A part of a page that stays out of the way until it's needed. Works without JavaScript. */
export function Fold({ label, open, children }: FoldProps) {
  return (
    <details className="fold" open={open}>
      <summary>
        {label}
        <Icon name="down" className="fold-arrow size-[18px]" />
      </summary>
      <div className="fold-body pt-2">{children}</div>
    </details>
  );
}
