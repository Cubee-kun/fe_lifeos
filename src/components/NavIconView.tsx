"use client";

import React from "react";
import {
  DEFAULT_NAV_ICONS,
  extractEmoji,
  isEmojiIconValue,
  NAV_ICON_REGISTRY,
  resolveNavIcons,
} from "@/lib/navIcons";
import type { NavIconPrefs, NavKey } from "@/types/lifeos";

interface NavIconViewProps {
  menuKey: NavKey;
  navIcons?: Partial<NavIconPrefs> | null;
  className?: string;
  emojiClassName?: string;
  style?: React.CSSProperties;
}

export function NavIconView({
  menuKey,
  navIcons,
  className = "h-[18px] w-[18px] shrink-0",
  emojiClassName = "text-[17px] leading-none shrink-0",
  style,
}: NavIconViewProps) {
  const resolved = resolveNavIcons(navIcons);
  const val = resolved[menuKey];

  if (isEmojiIconValue(val)) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center ${emojiClassName}`}
        style={style}
      >
        {extractEmoji(val)}
      </span>
    );
  }

  const Icon =
    NAV_ICON_REGISTRY[val] ?? NAV_ICON_REGISTRY[DEFAULT_NAV_ICONS[menuKey]];
  return <Icon className={className} style={style} />;
}
