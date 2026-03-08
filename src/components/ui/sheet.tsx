import {
  createContext,
  useContext,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/utils";

type SheetContextValue = {
  open: boolean;
  setOpen: (next: boolean) => void;
};

const SheetContext = createContext<SheetContextValue | null>(null);

function useSheetContext() {
  const context = useContext(SheetContext);
  if (!context) {
    throw new Error("Sheet components must be used inside <Sheet>");
  }
  return context;
}

type SheetProps = {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
};

export function Sheet({ children, open, onOpenChange }: SheetProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const resolvedOpen = isControlled ? open : internalOpen;

  const setOpen = (next: boolean) => {
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  const value = { open: resolvedOpen, setOpen };

  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>;
}

type SheetTriggerProps = {
  children: ReactNode;
};

export function SheetTrigger({ children }: SheetTriggerProps) {
  const { setOpen } = useSheetContext();
  return (
    <span onClick={() => setOpen(true)} style={{ display: "inline-flex" }}>
      {children}
    </span>
  );
}

type SheetCloseProps = {
  children: ReactNode;
};

export function SheetClose({ children }: SheetCloseProps) {
  const { setOpen } = useSheetContext();
  return (
    <span onClick={() => setOpen(false)} style={{ display: "inline-flex" }}>
      {children}
    </span>
  );
}

export function SheetPortal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}

type SheetContentProps = HTMLAttributes<HTMLDivElement>;

export function SheetContent({ className, children, ...props }: SheetContentProps) {
  const { open, setOpen } = useSheetContext();

  if (!open) {
    return null;
  }

  return (
    <SheetPortal>
      <div className="ui-sheet-root">
        <div className="ui-sheet-overlay" onClick={() => setOpen(false)} />
        <div
          className={cn("ui-sheet-content ui-sheet-from-right", className)}
          role="dialog"
          aria-modal="true"
          {...props}
        >
          {children}
        </div>
      </div>
    </SheetPortal>
  );
}

export function SheetHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ui-sheet-header", className)} {...props} />;
}

export function SheetTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("ui-sheet-title", className)} {...props} />;
}

export function SheetDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("ui-sheet-description", className)} {...props} />;
}
