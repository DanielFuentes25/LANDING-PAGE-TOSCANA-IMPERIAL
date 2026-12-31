import { type RefObject, useEffect } from "react";

export function useCloseOutside(dialog: RefObject<HTMLDialogElement | null>): void {
  useEffect(() => {
    const element = dialog.current;
    const close = ({ target }: MouseEvent): void => {
      if (target === element) element?.close();
    };
    element?.addEventListener("click", close);
    return () => element?.removeEventListener("click", close);
  }, [dialog]);
}
