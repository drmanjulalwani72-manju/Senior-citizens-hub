interface AppLogoMarkProps {
  size?: 'sm' | 'md';
}

export function AppLogoMark({ size = 'sm' }: AppLogoMarkProps) {
  const dim = size === 'sm' ? 'w-8 h-8 rounded-xl' : 'w-10 h-10 rounded-xl';
  return (
    <div
      className={`${dim} bg-[#7C4DAD] flex items-center justify-center shrink-0 shadow-xs`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="w-5 h-5">
        <circle
          cx="20"
          cy="20"
          r="15"
          fill="none"
          stroke="#FFF4CC"
          strokeWidth="2.2"
          strokeDasharray="78 14"
          strokeLinecap="round"
        />
        <path
          d="M20 29c-.5 0-1-.2-1.4-.5C14.3 24.9 11 21.8 11 17.4c0-3 2.4-5.4 5.4-5.4 1.7 0 3.1.8 3.6 2 .5-1.2 1.9-2 3.6-2 3 0 5.4 2.4 5.4 5.4 0 4.4-3.3 7.5-7.6 11.1-.4.3-.9.5-1.4.5z"
          fill="#FAFAFC"
        />
        <path
          d="M15 19.6h2.6l1.2-2.4 1.8 4.2 1.4-1.8H25"
          fill="none"
          stroke="#7C4DAD"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
