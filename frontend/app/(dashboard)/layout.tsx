import { SearchProvider } from "@/app/(dashboard)/components/SearchContext";
import { Sidebar } from "@/app/(dashboard)/components/Sidebar";
import { TopBar } from "@/app/(dashboard)/components/TopBar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SearchProvider>
      <div className="flex min-h-screen bg-wps-bg-page font-wps">
        <Sidebar />
        <div className="flex flex-1 flex-col">
          <TopBar />
          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </div>
    </SearchProvider>
  );
}
