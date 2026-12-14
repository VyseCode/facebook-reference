import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 24, ...props }: P, children: React.ReactNode) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
}

export const SearchIcon = (p: P) => base(p, <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const BellIcon = (p: P) => base(p, <><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" /><path d="M13.7 20a2 2 0 0 1-3.4 0" /></>);
export const MessengerIcon = (p: P) => base(p, <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z" />);
export const HomeIcon = (p: P) => base(p, <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z" /></>);
export const WatchIcon = (p: P) => base(p, <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="m10 9.5 5 2.5-5 2.5Z" fill="currentColor" stroke="none" /></>);
export const MarketplaceIcon = (p: P) => base(p, <><path d="M4 7 5.5 3h13L20 7" /><path d="M4 7h16v2a2.7 2.7 0 0 1-5.3.8A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-2.7-2.2A2.7 2.7 0 0 1 4 9Z" /><path d="M5 12.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.5" /></>);
export const GroupsIcon = (p: P) => base(p, <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" /><circle cx="17.5" cy="9" r="2.8" /><path d="M17 15.2c2.3.3 4 1.9 4.6 4.3" /></>);
export const EventsIcon = (p: P) => base(p, <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>);
export const FriendsIcon = GroupsIcon;
export const MemoriesIcon = (p: P) => base(p, <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3.5 2" /></>);
export const SavedIcon = (p: P) => base(p, <path d="M6 3h12v18l-6-4.5L6 21Z" />);
export const ChevronDownIcon = (p: P) => base(p, <path d="m6 9 6 6 6-6" />);
export const ChevronRightIcon = (p: P) => base(p, <path d="m9 6 6 6-6 6" />);
export const XIcon = (p: P) => base(p, <path d="M18 6 6 18M6 6l12 12" />);
export const PlusIcon = (p: P) => base(p, <path d="M12 5v14M5 12h14" />);
export const DotsIcon = (p: P) => base(p, <><circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" /></>);
export const DotsVerticalIcon = (p: P) => base(p, <><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none" /></>);
export const ThumbIcon = (p: P) => base(p, <path d="M7 22V11M7 11l4.2-7.2c1.6 0 2.8 1.3 2.8 2.9L13.5 11H20a2 2 0 0 1 2 2.4l-1.2 7A2 2 0 0 1 18.8 22H7Z" />);
export const CommentIcon = (p: P) => base(p, <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5Z" />);
export const ShareIcon = (p: P) => base(p, <><path d="M13 5.5 20 12l-7 6.5v-4C7 14.5 4.5 16 3 19c0-6 3-10 10-10.5Z" /></>);
export const GlobeIcon = (p: P) => base(p, <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" /></>);
export const LockIcon = (p: P) => base(p, <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>);
export const UsersIcon = (p: P) => base(p, <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" /><circle cx="17.5" cy="9" r="2.8" /><path d="M17 15.2c2.3.3 4 1.9 4.6 4.3" /></>);
export const PhotoIcon = (p: P) => base(p, <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m4 18 5-5 3 3 4-4 4 4" /></>);
export const VideoIcon = WatchIcon;
export const PlayIcon = (p: P) => base(p, <path d="M7 4.5v15l13-7.5Z" fill="currentColor" stroke="none" />);
export const SendIcon = (p: P) => base(p, <><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4Z" /></>);
export const CheckIcon = (p: P) => base(p, <path d="M20 6 9 17l-5-5" />);
export const HeartIcon = (p: P) => base(p, <path d="M12 20.5C6 16.5 3 13.3 3 9.6 3 6.9 5 5 7.6 5c1.7 0 3.4 1 4.4 2.5C13 6 14.7 5 16.4 5 19 5 21 6.9 21 9.6c0 3.7-3 6.9-9 10.9Z" />);
export const GridIcon = (p: P) => base(p, <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
export const SettingsIcon = (p: P) => base(p, <><circle cx="12" cy="12" r="3.2" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z" /></>);
export const LogoutIcon = (p: P) => base(p, <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>);
export const CakeIcon = (p: P) => base(p, <><path d="M4 21h16M5 21v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6" /><path d="M5 13c1.5 1.5 3 1.5 4.5 0 1.5 1.5 3 1.5 4.5 0 1.5 1.5 3 1.5 4.5 0" /><path d="M12 9V6M12 6c-1 0-1.6-.7-1.6-1.6C11.4 3.6 12 3 12 3s.6.6 1.6 1.4C13.6 5.3 13 6 12 6Z" /></>);
export const ClockIcon = (p: P) => base(p, <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>);
export const PinIcon = (p: P) => base(p, <><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.6" /></>);
export const BriefcaseIcon = (p: P) => base(p, <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V6a3 3 0 0 1 3-3 3 3 0 0 1 3 3v2M3 13h18" /></>);
export const EyeIcon = (p: P) => base(p, <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>);
export const EyeOffIcon = (p: P) => base(p, <><path d="M9.9 5.2A9.5 9.5 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.7M6.6 6.6A16.9 16.9 0 0 0 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1" /><path d="m3 3 18 18" /></>);
export const EditIcon = (p: P) => base(p, <><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></>);
export const TrashIcon = (p: P) => base(p, <><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></>);
export const InfoIcon = (p: P) => base(p, <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>);
export const TagIcon = (p: P) => base(p, <><path d="M12.6 2.9 21 11.3a2 2 0 0 1 0 2.8l-7.1 7.1a2 2 0 0 1-2.8 0L2.9 13a2 2 0 0 1-.6-1.4V4a2 2 0 0 1 2-2h7.3a2 2 0 0 1 1 .9Z" /><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" /></>);

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#0866ff" />
      <path d="M31.5 24.5h-6.2v13.2h-5.6V24.5h-3.4v-4.6h3.4v-3c0-3.4 1.7-5.4 5.3-5.4 1.5 0 2.9.2 3.3.3v4.1h-2.2c-1.4 0-1.8.7-1.8 1.8v2.2h4.2l-.6 4.6Z" fill="#fff" />
    </svg>
  );
}
