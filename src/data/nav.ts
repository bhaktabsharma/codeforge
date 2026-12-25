import {
  SquareTerminal,  BookOpen, Braces, Dumbbell, Hammer, LayoutDashboard, Route as RouteIcon,
  Settings, ShieldCheck, Trophy, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

export const NAV: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/languages', label: 'Explore languages', icon: Braces },
  { path: '/roadmap', label: 'Learning roadmap', icon: RouteIcon },
  { path: '/playground', label: 'Playground', icon: SquareTerminal },
  { path: '/practice', label: 'Practice arena', icon: Dumbbell },
  { path: '/projects', label: 'Project workshop', icon: Hammer },
  { path: '/security', label: 'Cybersecurity academy', icon: ShieldCheck },
  { path: '/handbook', label: 'Developer handbook', icon: BookOpen },
  { path: '/achievements', label: 'Achievements', icon: Trophy },
  { path: '/settings', label: 'Settings', icon: Settings },
];
