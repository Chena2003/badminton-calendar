import Image from 'next/image';
import headerLogo from './header-logo.png';

export default function Logo() {
  return (
    <div className="flex items-center justify-center">
      <Image
        src={headerLogo}
        alt="Badminton Calendar Logo"
        sizes="(min-width: 48rem) 80px, 64px"
        className="w-16 h-16 object-contain md:w-20 md:h-20"
        priority
      />
    </div>
  );
}
