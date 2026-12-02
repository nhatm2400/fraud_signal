import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { LockKey } from '@phosphor-icons/react/dist/csr/LockKey';
import { Pulse } from '@phosphor-icons/react/dist/csr/Pulse';
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight';
import { Play } from '@phosphor-icons/react/dist/csr/Play';
import { Pause } from '@phosphor-icons/react/dist/csr/Pause';
import { SquaresFour } from '@phosphor-icons/react/dist/csr/SquaresFour';
import { ChatText } from '@phosphor-icons/react/dist/csr/ChatText';
import { Megaphone } from '@phosphor-icons/react/dist/csr/Megaphone';
import { Target } from '@phosphor-icons/react/dist/csr/Target';
import { List } from '@phosphor-icons/react/dist/csr/List';
import { X } from '@phosphor-icons/react/dist/csr/X';
import { SignOut } from '@phosphor-icons/react/dist/csr/SignOut';
import { Rows } from '@phosphor-icons/react/dist/csr/Rows';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { QrCode } from '@phosphor-icons/react/dist/csr/QrCode';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { Warning } from '@phosphor-icons/react/dist/csr/Warning';
const icons = {
  shield: ShieldCheck,
  arrow: ArrowRight,
  back: ArrowLeft,
  check: Check,
  lock: LockKey,
  activity: Pulse,
  chevron: CaretRight,
  play: Play,
  pause: Pause,
  overview: SquaresFour,
  message: ChatText,
  campaign: Megaphone,
  target: Target,
  menu: List,
  close: X,
  signout: SignOut,
  rows: Rows,
  trash: Trash,
  qr: QrCode,
  plus: Plus,
  warning: Warning,
};
export type IconName = keyof typeof icons;
export function Icon({
  name = "shield",
  size = 24,
}: {
  name?: IconName;
  size?: number;
}) {
  const Glyph = icons[name];
  return <Glyph size={size} weight="regular" aria-hidden="true" />;
}
