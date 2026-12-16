"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PowerSyncProvider, usePowerSyncStatus } from "@/lib/powersync/PowersyncProvider";
import { Toaster } from "react-hot-toast";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shadcn-sidebar/app-sidebar";
import Header from "@/components/main-components/navigation/header/Header";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function LayoutContent({ children }: { children: React.ReactNode }) {
  const { error } = usePowerSyncStatus();
  const pathname = usePathname();
  const router = useRouter();
  const [checkingStartup, setCheckingStartup] = useState(() => {
    if (typeof window === "undefined") return false;
    const done = sessionStorage.getItem("nexpharm_initial_redirect_done");
    const savedDefault = localStorage.getItem("nexpharm_default_route");
    return !done && pathname === "/" && Boolean(savedDefault && savedDefault !== "/");
  });

  // Redirect to user's starred startup page on initial app launch without flashing Dashboard
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("nexpharm_initial_redirect_done")) {
      setCheckingStartup(false);
      return;
    }
    sessionStorage.setItem("nexpharm_initial_redirect_done", "1");
    const savedDefault = localStorage.getItem("nexpharm_default_route");
    if (savedDefault && savedDefault !== "/" && pathname === "/") {
      router.replace(savedDefault);
      return;
    }
    setCheckingStartup(false);
  }, [pathname, router]);

  useEffect(() => {
    if (checkingStartup && pathname !== "/") {
      setCheckingStartup(false);
    }
  }, [checkingStartup, pathname]);
 
  // Show error state if PowerSync fails
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-semibold mb-2">Connection Failed</h2>
        <p className="text-gray-600 mb-4 text-center max-w-md">
          {error.message}
        </p>
        <Button onClick={() => window.location.reload()}>
          Retry Connection
        </Button>
      </div>
    );
  }

  // Normal layout rendering
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <div>
          <Header />
          {checkingStartup ? (
            <div className="flex items-center justify-center min-h-[60vh]">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            children
          )}
        </div>
        <Toaster position="top-right" />
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PowerSyncProvider>
      <LayoutContent>{children}</LayoutContent>
    </PowerSyncProvider>
  );
}
