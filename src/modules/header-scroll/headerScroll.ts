import type React from 'react';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

/** HeaderScrollModule.swift beside this file. iOS only, and missing from iOS builds made before it. */
export const headerFollowsScroll = requireOptionalNativeModule('HeaderScrollModule') != null;

/**
 * Placed in a scrolling page's content (outside any nested scroll view), makes the iOS navigation bar follow that page:
 * see-through at the top, its standard look once content scrolls under it, faded by UIKit
 */
export const HeaderFollowsScroll: React.ComponentType = headerFollowsScroll
  ? requireNativeView('HeaderScrollModule')
  : () => null;
