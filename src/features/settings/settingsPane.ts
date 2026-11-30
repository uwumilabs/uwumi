import { createContext, useContext } from 'react';

/** TV: whether a settings screen is showing in Settings' right pane rather than on its own */
export const SettingsPaneContext = createContext(false);

export const useInSettingsPane = () => useContext(SettingsPaneContext);
