/** Fades pages in with opacity only: a transform here would stop fixed menus and panels from staying in place. */
export default function Template({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="page-fade">{children}</div>;
}
