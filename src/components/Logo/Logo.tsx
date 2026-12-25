import Image from 'next/image';
import logo from '../../../_public/badminton/logo.png';

export default function Logo() {
  return (
    <div className="flex items-center justify-center">
      <Image
        src={logo}
        alt="Badminton Calendar Logo"
        sizes="(min-width: 48rem) 96px, 80px"
        className="w-20 h-20 object-contain md:w-24 md:h-24"
        priority
      />
    </div>
  );
}
