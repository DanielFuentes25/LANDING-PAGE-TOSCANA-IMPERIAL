import { Icon } from "@/shared/ui/Icon.tsx";
import { openCallDialog } from "./call-dialog.ts";

export function CallButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} aria-haspopup="dialog" onClick={openCallDialog}>
      <Icon name="phone" size={20} />
      Llámanos
    </button>
  );
}
