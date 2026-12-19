import type { JSX, SVGProps } from 'react'
import searchIcon from '../../assets/search.svg'
import userIcon from '../../assets/user_icon.svg'
import emptyStar from '../../assets/empty_star.svg'
import filledStar from '../../assets/filed_star.svg'
import weddings from '../../assets/categories/weddings.svg'
import portraits from '../../assets/categories/portraits.svg'
import events from '../../assets/categories/events.svg'
import business from '../../assets/categories/buisness.svg'
import landscapes from '../../assets/categories/landscapes.svg'
import videos from '../../assets/categories/videos.svg'
import family from '../../assets/categories/family.svg'
import eatings from '../../assets/categories/eatings.svg'
import interior from '../../assets/categories/interior.svg'
import pregnant from '../../assets/categories/pregnant.svg'
import children from '../../assets/categories/children.svg'
import reportage from '../../assets/categories/reportage.svg'
import objects from '../../assets/categories/objects.svg'
import advertising from '../../assets/categories/advertising.svg'
import arrowDown from '../../assets/blue_arrow_down.svg'
import arrowLeft from '../../assets/arrow_left.svg'
import arrowRight from '../../assets/arrow_right.svg'
import editIcon from '../../assets/edit.svg'
import paperclipIcon from '../../assets/paper_clip.svg'
import emojiIcon from '../../assets/emoji.svg'
import sendIcon from '../../assets/send_message.svg'
import deliveredIcon from '../../assets/delivered.svg'
import watchedIcon from '../../assets/watched.svg'
import expandMenu from '../../assets/expand_menu.svg'
import pinBlue from '../../assets/pin_blue.svg'
import unpinBlue from '../../assets/unpin_blue.svg'
import basketBlue from '../../assets/basket-blue.svg'
import addRing from '../../assets/add_ring.svg'
import visiblePassword from '../../assets/visible_password.svg'
import notVisiblePassword from '../../assets/not_visible_password.svg'
import doneIcon from '../../assets/done.svg'
import formatIcon from '../../assets/format.svg'
import bookingRuleIcon from '../../assets/booking_rule.svg'
import durationIcon from '../../assets/duration.svg'
import departureIcon from '../../assets/departure.svg'

export type IconName =
  | 'logo'
  | 'user-circle'
  | 'user'
  | 'search'
  | 'star'
  | 'star-fill'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'settings'
  | 'chat'
  | 'notebook'
  | 'calendar'
  | 'image'
  | 'edit'
  | 'menu'
  | 'pin'
  | 'unpin'
  | 'plus'
  | 'add-ring'
  | 'trash'
  | 'close'
  | 'eye'
  | 'eye-off'
  | 'paperclip'
  | 'smile'
  | 'check'
  | 'heart'
  | 'reviews'
  | 'wedding'
  | 'portrait'
  | 'events'
  | 'business'
  | 'landscape'
  | 'video'
  | 'family'
  | 'food'
  | 'interior'
  | 'pregnant'
  | 'children'
  | 'reportage'
  | 'objects'
  | 'advertising'
  | 'send'
  | 'delivered'
  | 'watched'
  | 'done'
  | 'format'
  | 'booking-rule'
  | 'duration'
  | 'departure'

type GlyphProps = SVGProps<SVGSVGElement>

type AssetIcon = { src: string; width: number; height: number }

/** SVG files from assets, at the width and height written in the file. */
const assetIcons: Partial<Record<IconName, AssetIcon>> = {
  search: { src: searchIcon, width: 20, height: 20 },
  'user-circle': { src: userIcon, width: 40, height: 40 },
  star: { src: emptyStar, width: 20, height: 20 },
  'star-fill': { src: filledStar, width: 14, height: 14 },
  wedding: { src: weddings, width: 30, height: 30 },
  portrait: { src: portraits, width: 30, height: 30 },
  events: { src: events, width: 30, height: 30 },
  business: { src: business, width: 30, height: 30 },
  landscape: { src: landscapes, width: 30, height: 30 },
  video: { src: videos, width: 30, height: 30 },
  family: { src: family, width: 30, height: 30 },
  food: { src: eatings, width: 30, height: 30 },
  interior: { src: interior, width: 30, height: 30 },
  pregnant: { src: pregnant, width: 30, height: 30 },
  children: { src: children, width: 30, height: 30 },
  reportage: { src: reportage, width: 30, height: 30 },
  objects: { src: objects, width: 30, height: 30 },
  advertising: { src: advertising, width: 30, height: 30 },
  'chevron-down': { src: arrowDown, width: 20, height: 20 },
  'chevron-left': { src: arrowLeft, width: 20, height: 20 },
  'chevron-right': { src: arrowRight, width: 20, height: 20 },
  edit: { src: editIcon, width: 16, height: 16 },
  paperclip: { src: paperclipIcon, width: 25, height: 25 },
  smile: { src: emojiIcon, width: 25, height: 25 },
  send: { src: sendIcon, width: 18, height: 19 },
  delivered: { src: deliveredIcon, width: 16, height: 16 },
  watched: { src: watchedIcon, width: 16, height: 16 },
  menu: { src: expandMenu, width: 30, height: 30 },
  pin: { src: pinBlue, width: 30, height: 30 },
  unpin: { src: unpinBlue, width: 21, height: 20 },
  trash: { src: basketBlue, width: 20, height: 20 },
  'add-ring': { src: addRing, width: 20, height: 20 },
  eye: { src: visiblePassword, width: 30, height: 30 },
  'eye-off': { src: notVisiblePassword, width: 30, height: 30 },
  done: { src: doneIcon, width: 30, height: 30 },
  format: { src: formatIcon, width: 30, height: 30 },
  'booking-rule': { src: bookingRuleIcon, width: 30, height: 30 },
  duration: { src: durationIcon, width: 30, height: 30 },
  departure: { src: departureIcon, width: 30, height: 30 },
}

function PlaceholderGlyph(props: GlyphProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    </svg>
  )
}

/**
 * Swap any value for a real SVG icon component.
 * The component must accept the usual SVG props (`width`, `height`, `className`).
 */
const iconRegistry: Record<IconName, (props: GlyphProps) => JSX.Element> = {
  logo: PlaceholderGlyph,
  'user-circle': PlaceholderGlyph,
  user: PlaceholderGlyph,
  search: PlaceholderGlyph,
  star: PlaceholderGlyph,
  'star-fill': PlaceholderGlyph,
  'chevron-down': PlaceholderGlyph,
  'chevron-left': PlaceholderGlyph,
  'chevron-right': PlaceholderGlyph,
  settings: PlaceholderGlyph,
  chat: PlaceholderGlyph,
  notebook: PlaceholderGlyph,
  calendar: PlaceholderGlyph,
  image: PlaceholderGlyph,
  edit: PlaceholderGlyph,
  menu: PlaceholderGlyph,
  pin: PlaceholderGlyph,
  unpin: PlaceholderGlyph,
  plus: PlaceholderGlyph,
  'add-ring': PlaceholderGlyph,
  trash: PlaceholderGlyph,
  close: PlaceholderGlyph,
  eye: PlaceholderGlyph,
  'eye-off': PlaceholderGlyph,
  paperclip: PlaceholderGlyph,
  smile: PlaceholderGlyph,
  check: PlaceholderGlyph,
  heart: PlaceholderGlyph,
  reviews: PlaceholderGlyph,
  wedding: PlaceholderGlyph,
  portrait: PlaceholderGlyph,
  events: PlaceholderGlyph,
  business: PlaceholderGlyph,
  landscape: PlaceholderGlyph,
  video: PlaceholderGlyph,
  family: PlaceholderGlyph,
  food: PlaceholderGlyph,
  interior: PlaceholderGlyph,
  pregnant: PlaceholderGlyph,
  children: PlaceholderGlyph,
  reportage: PlaceholderGlyph,
  objects: PlaceholderGlyph,
  advertising: PlaceholderGlyph,
  send: PlaceholderGlyph,
  delivered: PlaceholderGlyph,
  watched: PlaceholderGlyph,
  done: PlaceholderGlyph,
  format: PlaceholderGlyph,
  'booking-rule': PlaceholderGlyph,
  duration: PlaceholderGlyph,
  departure: PlaceholderGlyph,
}

type IconProps = {
  name: IconName
  /** Used only for icons that are not yet a file in assets. Asset SVGs keep their own size. */
  size?: number
  className?: string
}

export function Icon({ name, size = 24, className }: IconProps) {
  const asset = assetIcons[name]
  const classNames = className ? `icon ${className}` : 'icon'
  if (asset) {
    return (
      <img
        className={classNames}
        src={asset.src}
        width={asset.width}
        height={asset.height}
        alt=""
        data-icon={name}
        draggable={false}
      />
    )
  }

  const Glyph = iconRegistry[name]
  return <Glyph className={classNames} width={size} height={size} data-icon={name} aria-hidden="true" />
}
