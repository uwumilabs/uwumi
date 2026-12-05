import { requireOptionalNativeModule } from 'expo';
import { isTV } from '@/utils/tv';

interface FocusMemoryModule {
  save: () => Promise<void>;
  restore: () => Promise<void>;
}

/** FocusMemoryModule.kt beside this file, Android only. Missing from builds made before it */
const focusMemory = isTV ? requireOptionalNativeModule<FocusMemoryModule>('FocusMemoryModule') : null;

/** TV: keeps the focused view, as a dialog opens */
export const saveFocus = () => void focusMemory?.save();

/** TV: gives the view kept by the last `saveFocus` the focus back, as its dialog closes */
export const restoreFocus = () => void focusMemory?.restore();
