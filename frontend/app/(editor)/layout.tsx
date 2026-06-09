/**
 * Editor layout — full-screen, no launcher chrome (no Sidebar, no TopBar).
 * The SpreadsheetEditor renders its own AppChromeSheets.
 */
export default function EditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
