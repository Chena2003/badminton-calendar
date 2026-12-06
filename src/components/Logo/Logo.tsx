import { useTranslations } from 'next-intl';
import Image from 'next/image';

export default function Logo() {
  const t = useTranslations('All');

  return (
    <div className="flex items-center justify-center">
      <Image
        src="/logo.png"
        alt="Badminton Calendar Logo"
        width={80}
        height={80}
        className="w-16 h-16 md:w-20 md:h-20"
        priority
      />
    </div>
  );
}