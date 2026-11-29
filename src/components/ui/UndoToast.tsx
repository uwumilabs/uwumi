import React from 'react';
import { Button } from './Button';
import { Toast, type useToast } from './heroui';

// Long enough to read it and reach Undo; heroui's default 4 s isn't
const UNDO_DURATION = 8000;

type ToastApi = ReturnType<typeof useToast>['toast'];

/** The snackbar after a removal: one line saying what went, and Undo as a text button */
export const showUndoToast = (toast: ToastApi, message: string, onUndo: () => void) =>
  toast.show({
    duration: UNDO_DURATION,
    component: (props) => (
      <Toast {...props} testID="undo-toast" className="flex-row items-center gap-3">
        <Toast.Title className="flex-1" numberOfLines={1}>
          {message}
        </Toast.Title>
        <Toast.Action
          testID="undo-toast-action"
          variant="ghost"
          onPress={() => {
            onUndo();
            props.hide(props.id);
          }}>
          <Button.Label className="font-bold text-accent">Undo</Button.Label>
        </Toast.Action>
      </Toast>
    ),
  });
