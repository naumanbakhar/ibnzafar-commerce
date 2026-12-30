// Small consistent line icons. Decorative unless a parent supplies a label.
const paths = {
  search: 'M21 21l-5-5m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  bag: 'M5 8h14l1 13H4L5 8zm4 1V6a3 3 0 016 0v3',
  user: 'M19 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2m11-13a4 4 0 11-8 0 4 4 0 018 0z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  truck: 'M2 5h13v13H2V5zm13 5h4l3 4v4h-7M6 20a2 2 0 100-4 2 2 0 000 4zm13 0a2 2 0 100-4 2 2 0 000 4z',
  shield: 'M12 22s8-4 8-12V5l-8-3-8 3v5c0 8 8 12 8 12zM8 12l3 3 5-6',
  box: 'M12 2l9 5v10l-9 5-9-5V7l9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  check: 'M5 12l4 4L19 6',
  image: 'M4 4h16v16H4zM4 16l5-5 5 5 2-2 4 4M16 8h.01',
  layout: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
}
export default function StoreIcon({ name, size = 22, className = '' }) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.box}/></svg>
}
