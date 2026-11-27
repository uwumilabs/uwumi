import React from 'react';
import type { PageScroll } from '@/features/info/hooks/pageScroll';

export interface InfoTopBarProps {
  scroll: PageScroll;
  children: React.ReactNode;
}

export const InfoTopBar = ({ children }: InfoTopBarProps) => <>{children}</>;
