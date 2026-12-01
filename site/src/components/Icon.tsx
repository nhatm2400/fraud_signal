import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { LockKey } from '@phosphor-icons/react/dist/csr/LockKey';
import { Pulse } from '@phosphor-icons/react/dist/csr/Pulse';
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight';
import { Play } from '@phosphor-icons/react/dist/csr/Play';
import { Pause } from '@phosphor-icons/react/dist/csr/Pause';
const icons = {
  shield: ShieldCheck,
  arrow: ArrowRight,
  check: Check,
  lock: LockKey,
  activity: Pulse,
  chevron: CaretRight,
  play: Play,
  pause: Pause,
};
export function Icon({
  name = "shield",
  size = 24,
}: {
  name?: keyof typeof icons;
  size?: number;
}) {
  const Glyph = icons[name];
  return <Glyph size={size} weight="regular" aria-hidden="true" />;
}
