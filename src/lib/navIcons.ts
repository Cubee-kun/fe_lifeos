import {
  Award,
  Bell,
  BookHeart,
  BookOpen,
  Brush,
  Cake,
  CalendarCheck2,
  CalendarDays,
  CalendarHeart,
  Cat,
  Clock,
  Clover,
  Coffee,
  Cog,
  Compass,
  Crown,
  Feather,
  Flag,
  Flame,
  Flower2,
  Gem,
  Gift,
  Heart,
  HeartHandshake,
  Home,
  MapPin,
  MessageCircleHeart,
  Moon,
  Mountain,
  Music,
  NotebookPen,
  Palette,
  PenLine,
  Plane,
  Quote,
  Rainbow,
  Rocket,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkle,
  Sparkles,
  Sprout,
  Star,
  Stars,
  Sun,
  Target,
  Trophy,
  UserCog,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import type { NavIconPrefs, NavKey } from "@/types/lifeos";

export interface NavIconOption {
  id: string;
  label: string;
  icon?: LucideIcon;
  emoji?: string;
}

export const DEFAULT_NAV_ICONS: NavIconPrefs = {
  home: "home",
  goals: "target",
  calendar: "calendar-days",
  reflect: "book-heart",
  settings: "settings",
};

export const NAV_ICON_REGISTRY: Record<string, LucideIcon> = {
  // Home
  home: Home,
  heart: Heart,
  sparkles: Sparkles,
  coffee: Coffee,
  compass: Compass,
  sun: Sun,
  flower: Flower2,
  smile: Smile,
  crown: Crown,
  cat: Cat,
  // Goals
  target: Target,
  trophy: Trophy,
  flame: Flame,
  rocket: Rocket,
  star: Star,
  flag: Flag,
  gem: Gem,
  award: Award,
  mountain: Mountain,
  sprout: Sprout,
  // Calendar
  "calendar-days": CalendarDays,
  "calendar-heart": CalendarHeart,
  clock: Clock,
  "calendar-check": CalendarCheck2,
  bell: Bell,
  "map-pin": MapPin,
  plane: Plane,
  cake: Cake,
  moon: Moon,
  rainbow: Rainbow,
  // Reflect
  "book-heart": BookHeart,
  "book-open": BookOpen,
  feather: Feather,
  "pen-line": PenLine,
  "heart-handshake": HeartHandshake,
  "notebook-pen": NotebookPen,
  "message-heart": MessageCircleHeart,
  quote: Quote,
  clover: Clover,
  music: Music,
  // Settings
  settings: Settings,
  palette: Palette,
  sliders: SlidersHorizontal,
  wand: Wand2,
  sparkle: Sparkle,
  "user-cog": UserCog,
  brush: Brush,
  cog: Cog,
  stars: Stars,
  gift: Gift,
};

export const NAV_MENU_OPTIONS: Record<
  NavKey,
  { label: string; options: NavIconOption[]; emojis: NavIconOption[] }
> = {
  home: {
    label: "Home",
    options: [
      { id: "home", label: "Rumah", icon: Home },
      { id: "heart", label: "Hati", icon: Heart },
      { id: "sparkles", label: "Kilau", icon: Sparkles },
      { id: "flower", label: "Bunga", icon: Flower2 },
      { id: "cat", label: "Kucing", icon: Cat },
      { id: "crown", label: "Mahkota", icon: Crown },
      { id: "coffee", label: "Kopi", icon: Coffee },
      { id: "sun", label: "Matahari", icon: Sun },
      { id: "smile", label: "Senyum", icon: Smile },
      { id: "compass", label: "Kompas", icon: Compass },
    ],
    emojis: [
      { id: "emoji:🏡", label: "Rumah", emoji: "🏡" },
      { id: "emoji:🌸", label: "Sakura", emoji: "🌸" },
      { id: "emoji:🧸", label: "Teddy", emoji: "🧸" },
      { id: "emoji:🍓", label: "Berry", emoji: "🍓" },
      { id: "emoji:💑", label: "Couple", emoji: "💑" },
      { id: "emoji:🐱", label: "Meow", emoji: "🐱" },
      { id: "emoji:🌷", label: "Tulip", emoji: "🌷" },
      { id: "emoji:☁️", label: "Awan", emoji: "☁️" },
      { id: "emoji:💖", label: "Love", emoji: "💖" },
      { id: "emoji:✨", label: "Sparkle", emoji: "✨" },
    ],
  },
  goals: {
    label: "Goals",
    options: [
      { id: "target", label: "Target", icon: Target },
      { id: "star", label: "Bintang", icon: Star },
      { id: "trophy", label: "Piala", icon: Trophy },
      { id: "flame", label: "Semangat", icon: Flame },
      { id: "rocket", label: "Roket", icon: Rocket },
      { id: "gem", label: "Permata", icon: Gem },
      { id: "sprout", label: "Tumbuh", icon: Sprout },
      { id: "flag", label: "Bendera", icon: Flag },
      { id: "award", label: "Medali", icon: Award },
      { id: "mountain", label: "Puncak", icon: Mountain },
    ],
    emojis: [
      { id: "emoji:🎯", label: "Target", emoji: "🎯" },
      { id: "emoji:🌟", label: "Bintang", emoji: "🌟" },
      { id: "emoji:🏆", label: "Piala", emoji: "🏆" },
      { id: "emoji:🚀", label: "Roket", emoji: "🚀" },
      { id: "emoji:🔥", label: "Api", emoji: "🔥" },
      { id: "emoji:💎", label: "Berlian", emoji: "💎" },
      { id: "emoji:🌱", label: "Tumbuh", emoji: "🌱" },
      { id: "emoji:👑", label: "Raja", emoji: "👑" },
      { id: "emoji:🎀", label: "Pita", emoji: "🎀" },
      { id: "emoji:🌈", label: "Pelangi", emoji: "🌈" },
    ],
  },
  calendar: {
    label: "Calendar",
    options: [
      { id: "calendar-days", label: "Kalender", icon: CalendarDays },
      { id: "calendar-heart", label: "Date Day", icon: CalendarHeart },
      { id: "calendar-check", label: "Check-in", icon: CalendarCheck2 },
      { id: "clock", label: "Waktu", icon: Clock },
      { id: "cake", label: "Spesial", icon: Cake },
      { id: "rainbow", label: "Pelangi", icon: Rainbow },
      { id: "moon", label: "Bulan", icon: Moon },
      { id: "plane", label: "Liburan", icon: Plane },
      { id: "map-pin", label: "Lokasi", icon: MapPin },
      { id: "bell", label: "Pengingat", icon: Bell },
    ],
    emojis: [
      { id: "emoji:📅", label: "Kalender", emoji: "📅" },
      { id: "emoji:🗓️", label: "Agenda", emoji: "🗓️" },
      { id: "emoji:🎂", label: "Kue", emoji: "🎂" },
      { id: "emoji:🌙", label: "Bulan", emoji: "🌙" },
      { id: "emoji:✈️", label: "Trip", emoji: "✈️" },
      { id: "emoji:⏰", label: "Alarm", emoji: "⏰" },
      { id: "emoji:💐", label: "Buket", emoji: "💐" },
      { id: "emoji:🎉", label: "Momen", emoji: "🎉" },
      { id: "emoji:☀️", label: "Cerah", emoji: "☀️" },
      { id: "emoji:💌", label: "Date", emoji: "💌" },
    ],
  },
  reflect: {
    label: "Reflect",
    options: [
      { id: "book-heart", label: "Jurnal", icon: BookHeart },
      { id: "message-heart", label: "Curhat", icon: MessageCircleHeart },
      { id: "heart-handshake", label: "Pasangan", icon: HeartHandshake },
      { id: "feather", label: "Pena Bulu", icon: Feather },
      { id: "notebook-pen", label: "Catatan", icon: NotebookPen },
      { id: "book-open", label: "Buku", icon: BookOpen },
      { id: "clover", label: "Clover", icon: Clover },
      { id: "pen-line", label: "Tulis", icon: PenLine },
      { id: "quote", label: "Kutipan", icon: Quote },
      { id: "music", label: "Vibe", icon: Music },
    ],
    emojis: [
      { id: "emoji:💌", label: "Surat", emoji: "💌" },
      { id: "emoji:🫶", label: "Peluk", emoji: "🫶" },
      { id: "emoji:📖", label: "Diary", emoji: "📖" },
      { id: "emoji:🦋", label: "Kupu", emoji: "🦋" },
      { id: "emoji:💭", label: "Pikiran", emoji: "💭" },
      { id: "emoji:🍀", label: "Clover", emoji: "🍀" },
      { id: "emoji:✍️", label: "Tulis", emoji: "✍️" },
      { id: "emoji:🎵", label: "Musik", emoji: "🎵" },
      { id: "emoji:🤍", label: "Tulus", emoji: "🤍" },
      { id: "emoji:🌻", label: "Bunga", emoji: "🌻" },
    ],
  },
  settings: {
    label: "Settings",
    options: [
      { id: "settings", label: "Pengaturan", icon: Settings },
      { id: "wand", label: "Magic", icon: Wand2 },
      { id: "palette", label: "Palet", icon: Palette },
      { id: "stars", label: "Bintang", icon: Stars },
      { id: "brush", label: "Kuas", icon: Brush },
      { id: "gift", label: "Kado", icon: Gift },
      { id: "sliders", label: "Sliders", icon: SlidersHorizontal },
      { id: "sparkle", label: "Sparkle", icon: Sparkle },
      { id: "user-cog", label: "Profil", icon: UserCog },
      { id: "cog", label: "Gear", icon: Cog },
    ],
    emojis: [
      { id: "emoji:⚙️", label: "Gear", emoji: "⚙️" },
      { id: "emoji:✨", label: "Magic", emoji: "✨" },
      { id: "emoji:🎨", label: "Palet", emoji: "🎨" },
      { id: "emoji:🪄", label: "Tongkat", emoji: "🪄" },
      { id: "emoji:🎀", label: "Pita", emoji: "🎀" },
      { id: "emoji:🫧", label: "Bubble", emoji: "🫧" },
      { id: "emoji:💫", label: "Kilau", emoji: "💫" },
      { id: "emoji:🌸", label: "Bunga", emoji: "🌸" },
      { id: "emoji:💎", label: "Permata", emoji: "💎" },
      { id: "emoji:🧸", label: "Cute", emoji: "🧸" },
    ],
  },
};

export interface NavIconPack {
  id: string;
  name: string;
  description: string;
  isEmojiPack?: boolean;
  icons: NavIconPrefs;
}

export const NAV_ICON_PACKS: NavIconPack[] = [
  {
    id: "classic",
    name: "Classic LifeOS",
    description: "Ikon rapi & modern",
    icons: DEFAULT_NAV_ICONS,
  },
  {
    id: "sweet",
    name: "Sweet & Cute",
    description: "Ikon romantis",
    icons: {
      home: "flower",
      goals: "gem",
      calendar: "calendar-heart",
      reflect: "message-heart",
      settings: "wand",
    },
  },
  {
    id: "cozy",
    name: "Cozy Journal",
    description: "Ikon hangat & estetik",
    icons: {
      home: "coffee",
      goals: "sprout",
      calendar: "rainbow",
      reflect: "feather",
      settings: "palette",
    },
  },
  {
    id: "dreamy",
    name: "Dreamy Night",
    description: "Ikon elegan",
    icons: {
      home: "sparkles",
      goals: "rocket",
      calendar: "moon",
      reflect: "clover",
      settings: "stars",
    },
  },
  {
    id: "emoji-cute",
    name: "Emoji Cute 🌸",
    description: "Emoticon manis",
    isEmojiPack: true,
    icons: {
      home: "emoji:🏡",
      goals: "emoji:🎯",
      calendar: "emoji:📅",
      reflect: "emoji:💌",
      settings: "emoji:✨",
    },
  },
  {
    id: "emoji-couple",
    name: "Emoji Couple 💕",
    description: "Tema pasangan",
    isEmojiPack: true,
    icons: {
      home: "emoji:💑",
      goals: "emoji:🌟",
      calendar: "emoji:💐",
      reflect: "emoji:🫶",
      settings: "emoji:🎀",
    },
  },
  {
    id: "emoji-cozy",
    name: "Emoji Cozy 🧸",
    description: "Gemas & tenang",
    isEmojiPack: true,
    icons: {
      home: "emoji:🧸",
      goals: "emoji:🌱",
      calendar: "emoji:🌙",
      reflect: "emoji:📖",
      settings: "emoji:🎨",
    },
  },
  {
    id: "emoji-fun",
    name: "Emoji Fun 🍓",
    description: "Ceria & playful",
    isEmojiPack: true,
    icons: {
      home: "emoji:🍓",
      goals: "emoji:🚀",
      calendar: "emoji:🎂",
      reflect: "emoji:🦋",
      settings: "emoji:🪄",
    },
  },
];

export function isEmojiIconValue(value: string | undefined | null): boolean {
  return Boolean(value && value.startsWith("emoji:") && value.length > 6);
}

export function extractEmoji(value: string): string {
  return value.replace(/^emoji:/, "");
}

function isValidIconValue(value: string | undefined): value is string {
  if (!value) return false;
  return isEmojiIconValue(value) || Boolean(NAV_ICON_REGISTRY[value]);
}

export function resolveNavIcons(
  custom?: Partial<NavIconPrefs> | null
): NavIconPrefs {
  return {
    home: isValidIconValue(custom?.home) ? custom.home : DEFAULT_NAV_ICONS.home,
    goals: isValidIconValue(custom?.goals)
      ? custom.goals
      : DEFAULT_NAV_ICONS.goals,
    calendar: isValidIconValue(custom?.calendar)
      ? custom.calendar
      : DEFAULT_NAV_ICONS.calendar,
    reflect: isValidIconValue(custom?.reflect)
      ? custom.reflect
      : DEFAULT_NAV_ICONS.reflect,
    settings: isValidIconValue(custom?.settings)
      ? custom.settings
      : DEFAULT_NAV_ICONS.settings,
  };
}

export function getNavIconComponent(
  key: NavKey,
  custom?: Partial<NavIconPrefs> | null
): LucideIcon {
  const resolved = resolveNavIcons(custom);
  const val = resolved[key];
  return NAV_ICON_REGISTRY[val] ?? NAV_ICON_REGISTRY[DEFAULT_NAV_ICONS[key]];
}
