import { createContext, useContext } from 'react';

/** Whether a settings screen is showing in Settings' right pane (TV, a wide window) rather than on its own */
export const SettingsPaneContext = createContext(false);

export const useInSettingsPane = () => useContext(SettingsPaneContext);
