import { LayoutGrid, ChartNoAxesCombined, Globe, FileText, Settings } from 'lucide-react'

export const navigation = [
  {
    path: '/overview',
    label: 'Overview',
    title: 'Executive overview',
    description: 'A clear view of electricity demand across your network.',
    icon: LayoutGrid,
  },
  {
    path: '/demand',
    label: 'Demand Analytics',
    title: 'Demand analytics',
    description: 'Investigate demand, forecast accuracy and peak periods.',
    icon: ChartNoAxesCombined,
  },
  {
    path: '/regional',
    label: 'Regional Performance',
    title: 'Regional performance',
    description: 'Compare electricity demand across weather zones.',
    icon: Globe,
  },
  {
    path: '/reports',
    label: 'Reports',
    title: 'Reports',
    description: 'Configure, review and export demand readings.',
    icon: FileText,
  },
  {
    path: '/settings',
    label: 'Settings',
    title: 'Settings',
    description: 'Demonstration workspace.',
    icon: Settings,
  },
] as const
