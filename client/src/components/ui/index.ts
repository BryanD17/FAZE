/**
 * FAZE UI kit (docs/overhaul/SPEC.md §4.3). Import from here:
 *
 *   import { Button, Card, PageHeader } from '../components/ui/index.ts';
 */
export { cx } from './cx.ts';
export { Icon, iconNames, type IconName, type IconProps } from './Icon.tsx';
export {
  Button,
  LinkButton,
  Spinner,
  buttonClasses,
  type ButtonProps,
  type ButtonSize,
  type ButtonStyleOptions,
  type ButtonVariant,
  type LinkButtonProps,
} from './Button.tsx';
export {
  Card,
  CardHeader,
  type CardHeaderProps,
  type CardPadding,
  type CardProps,
} from './Card.tsx';
export { Badge, type BadgeProps, type BadgeTone } from './Badge.tsx';
export { Chip, type ChipProps } from './Chip.tsx';
export {
  Input,
  Select,
  Textarea,
  controlClass,
  type InputProps,
  type SelectProps,
  type TextareaProps,
} from './Input.tsx';
export { Field, type FieldControlProps, type FieldProps } from './Field.tsx';
export {
  Skeleton,
  SkeletonCard,
  SkeletonPage,
  SkeletonRows,
  SkeletonStats,
  SkeletonText,
  type SkeletonCardProps,
  type SkeletonProps,
  type SkeletonRowsProps,
} from './Skeleton.tsx';
export { EmptyState, type EmptyStateProps } from './EmptyState.tsx';
export { ErrorNotice, type ErrorNoticeProps } from './ErrorNotice.tsx';
export { Dialog, type DialogProps, type DialogSize } from './Dialog.tsx';
export { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog.tsx';
export { Avatar, type AvatarProps, type AvatarSize } from './Avatar.tsx';
export { GameTile, type GameTileProps, type GameTileSize } from './GameTile.tsx';
export { TierBadge, type TierBadgeProps, type TierBadgeSize } from './TierBadge.tsx';
export { ScoreRing, type ScoreRingProps, type ScoreRingSize } from './ScoreRing.tsx';
export { ScoreBreakdown, SCORE_PARTS, type ScoreBreakdownProps } from './ScoreBreakdown.tsx';
export { SlotMeter, type SlotMeterProps } from './SlotMeter.tsx';
export { StatTile, type StatTileProps, type StatTone } from './StatTile.tsx';
export { PageHeader, type Crumb, type PageHeaderProps } from './PageHeader.tsx';
export { Tabs, type TabItem, type TabsProps } from './Tabs.tsx';
