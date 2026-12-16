// Small line icons. Drawn here so no icon package is needed.
const paths = {
  glass: <><path d="M9 3h6M10 3v6l-4.5 8.5A2.5 2.5 0 0 0 7.7 21h8.6a2.5 2.5 0 0 0 2.2-3.5L14 9V3" /><path d="M7.5 15h9" /></>,
  tools: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3" /><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" /></>,
  vape: <><rect x="8" y="7" width="8" height="14" rx="2" /><path d="M10 7V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V7M11 12h2" /></>,
  pin: <><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21Z" /><circle cx="12" cy="9.500" r="2.5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 20.500c1.200-3.600 4.300-5.500 8-5.500s6.800 1.900 8 5.500" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  phone: <path d="M5 4h4l1.500 4.500-2 1.500a12 12 0 0 0 5.500 5.500l1.500-2L20 15v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" />,
  // Trust strip (components/TrustStrip.js)
  pay: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>,
  store: <><path d="M4 10v10h16V10M3 6l1.500-3h15L21 6v1.500a2.500 2.500 0 0 1-4.500 1.500 2.500 2.500 0 0 1-4.500 0 2.500 2.500 0 0 1-4.500 0A2.500 2.500 0 0 1 3 7.500Z" /><path d="M10 20v-5h4v5" /></>,
  star: <path d="M12 3.500l2.600 5.300 5.900.900-4.300 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800L3.500 9.700l5.900-.900Z" />,
  // Phone menu (components/MobileMenu.js)
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name] || paths.glass}
    </svg>
  );
}
