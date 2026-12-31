export const CALL_DIALOG_ID = "llamar";

export function openCallDialog(): void {
  const dialog = document.getElementById(CALL_DIALOG_ID);
  if (dialog instanceof HTMLDialogElement) dialog.showModal();
}
