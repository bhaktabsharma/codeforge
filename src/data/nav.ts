import {
  BookOpen, Braces, Dumbbell, Hammer, LayoutDashboard, Route as RouteIcon,
  Settings, ShieldCheck, Trophy, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Milestone that delivers this page. Undefined means the page works today. */
  milestone?: number;
  /** What the page will do once built. Shown on planned pages. */
  planned?: string[];
}

export const NAV: NavItem[] = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/languages', label: 'Explore languages', icon: Braces },
  { path: '/roadmap', label: 'Learning roadmap', icon: RouteIcon },
  { path: '/practice', label: 'Practice arena', icon: Dumbbell },
  { path: '/projects', label: 'Project workshop', icon: Hammer },
  {
    path: '/security', label: 'Cybersecurity academy', icon: ShieldCheck, milestone: 7,
    planned: [
      'Programming-based security lessons that build on the programming academy',
      'Labs that use only code you own, simulated environments or authorized targets',
      'Secure coding exercises and security automation projects',
      'Web security learning paths',
    ],
  },
  {
    path: '/handbook', label: 'Developer handbook', icon: BookOpen, milestone: 8,
    planned: [
      'Quick references for each language',
      'Plain-language explanations of common error messages',
      'Guides for contributing lessons and curricula',
    ],
  },
  { path: '/achievements', label: 'Achievements', icon: Trophy },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export function getNavItem(path: string): NavItem | undefined {
  return NAV.find((n) => n.path === path);
}
