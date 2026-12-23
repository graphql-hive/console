import type { LaboratoryPreflightApprovalRequest } from '../../lib/preflight';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

export const PreflightApprovalDialog = (props: {
  request: LaboratoryPreflightApprovalRequest | null;
  onAnswer: (approved: boolean) => void;
}) => (
  <Dialog
    open={props.request !== null}
    onOpenChange={open => {
      if (!open) {
        props.onAnswer(false);
      }
    }}
  >
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Review preflight script</DialogTitle>
      </DialogHeader>
      <DialogDescription>
        {props.request?.isChanged
          ? 'This script has changed since you approved it. '
          : 'This script is shared and may have been written by someone else. '}
        It runs in your browser before requests. It can read your environment variables, ask you for
        input, change request headers and send data to any server. Approve it only if you trust what
        it does.
      </DialogDescription>
      <pre
        aria-label="Preflight script source"
        // Focusable so the whole script can be scrolled with the keyboard.
        tabIndex={0}
        className="max-h-80 overflow-auto rounded-md border bg-card p-3 font-mono text-xs break-all whitespace-pre-wrap"
      >
        {props.request?.script}
      </pre>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => props.onAnswer(false)}>
          Keep off
        </Button>
        <Button type="button" onClick={() => props.onAnswer(true)}>
          Approve script
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
