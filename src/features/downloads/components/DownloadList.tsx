import type React from 'react';
import type { DownloadListProps } from './shared';

// Platforms other than Android and iOS have no native list
export const DownloadList: React.FC<DownloadListProps> = () => null;
