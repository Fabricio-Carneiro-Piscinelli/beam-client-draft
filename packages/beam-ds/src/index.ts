/**
 * Beam Design System: React components styled with Tailwind CSS v4.
 *
 * In the app's entry CSS (the theme replaces Tailwind's palette and scales with Beam's):
 *
 *   @import "tailwindcss";
 *   @import "@beam/ds/theme.css";
 *
 * In JS, once:
 *
 *   import '@beam/ds/fonts.css';
 *   import { AppShell, Button, DataTable } from '@beam/ds';
 *   import { Wrench } from '@beam/ds/icons';
 *
 * Catalog with props, tokens and examples: packages/beam-ds/docs/components.md.
 */
export { cn } from './lib/cn';
export { chartColor, type Space, type Tone, type StatusTone, type ChartColor } from './lib/types';

export { BeamLogo, BeamLogoSimple, type BeamLogoProps, type BeamLogoTone, type BeamLogoVariant } from './components/BeamLogo';
export { Icon, type IconProps, type IconTone } from './components/Icon';
export {
  AppShell,
  Rail,
  RailItem,
  railItemClasses,
  PageHeader,
  Stack,
  Inline,
  Grid,
  Divider,
  type AppShellProps,
  type RailProps,
  type RailItemProps,
  type PageHeaderProps,
  type StackProps,
  type GridProps,
} from './components/layout';
export { Heading, Text, Overline, Link, type HeadingProps, type TextProps, type TextTone, type LinkProps } from './components/typography';
export {
  Button,
  IconButton,
  buttonClasses,
  type ButtonProps,
  type ButtonVariant,
  type ButtonSize,
  type IconButtonProps,
} from './components/Button';
export {
  Tabs,
  SegmentedControl,
  Breadcrumbs,
  Pagination,
  type TabItem,
  type TabsProps,
  type SegmentedControlProps,
  type BreadcrumbItem,
  type PaginationProps,
} from './components/navigation';
export { DataTable, type DataTableColumn, type DataTableProps, type SortValue } from './components/DataTable';
export {
  Tag,
  TagList,
  Status,
  Dot,
  Avatar,
  UserLabel,
  Count,
  Badge,
  Code,
  Thumbnail,
  initials,
  type TagProps,
  type StatusProps,
  type AvatarProps,
  type AvatarTone,
  type UserLabelProps,
  type BadgeProps,
  type ThumbnailProps,
} from './components/display';
export {
  Card,
  KpiGroup,
  Kpi,
  StatCard,
  KeyValueList,
  ProgressBar,
  type CardProps,
  type KpiProps,
  type StatCardProps,
  type KeyValueItem,
  type KeyValueListProps,
  type ProgressBarProps,
} from './components/cards';
export {
  BarChart,
  DonutChart,
  Legend,
  type BarChartProps,
  type BarChartSeries,
  type BarChartDatum,
  type DonutChartProps,
  type DonutSegment,
  type LegendItem,
} from './components/charts';
export { Timeline, ValueChange, type TimelineItem } from './components/Timeline';
export { EmptyState, Banner, type EmptyStateProps, type BannerProps, type BannerTone } from './components/feedback';
export { Spinner, type SpinnerProps } from './components/Spinner';
export {
  Drawer,
  Modal,
  ActionMenu,
  type DrawerProps,
  type ModalProps,
  type ActionMenuItem,
  type ActionMenuProps,
} from './components/overlays';
export {
  FormField,
  TextField,
  SearchInput,
  TextArea,
  Select,
  Checkbox,
  RadioGroup,
  Switch,
  type FormFieldProps,
  type TextFieldProps,
  type TextAreaProps,
  type SelectProps,
  type SelectOption,
  type CheckboxProps,
  type RadioGroupProps,
  type SwitchProps,
} from './components/forms';
