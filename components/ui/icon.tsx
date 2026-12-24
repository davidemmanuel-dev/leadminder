import {
  BriefcaseBusiness,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleUser,
  CircleX,
  Clock,
  Download,
  Ellipsis,
  LogOut,
  Mail,
  MessageCircle,
  Moon,
  Phone,
  Plus,
  Printer,
  FileText,
  Search,
  Smartphone,
  Star,
  Sun,
  TrendingUp,
  Trophy,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

/** Our names for the Lucide icons the app uses (the thin line icons from the design video). */
const ICONS = {
  star: Star,
  clients: Users,
  deals: BriefcaseBusiness,
  more: Ellipsis,
  plus: Plus,
  back: ChevronLeft,
  forward: ChevronRight,
  down: ChevronDown,
  whatsapp: MessageCircle,
  call: Phone,
  email: Mail,
  import: Download,
  search: Search,
  tick: Check,
  team: UsersRound,
  profile: CircleUser,
  sun: Sun,
  moon: Moon,
  phone: Smartphone,
  logout: LogOut,
  pipeline: TrendingUp,
  late: Clock,
  won: Trophy,
  lost: CircleX,
  print: Printer,
  quote: FileText,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

/** Thin line icons in the text's own colour. Decorative: give the button or link its own label. */
export function Icon({ name, className = "size-5", weight = 1.75 }: { name: IconName; className?: string; weight?: number }) {
  const Shape = ICONS[name];
  return <Shape aria-hidden="true" data-icon={name} className={`shrink-0 ${className}`} strokeWidth={Math.min(weight, 2.25)} />;
}
