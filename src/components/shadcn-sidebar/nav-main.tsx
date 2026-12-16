"use client";

import { useState } from "react";
import { ChevronRight, Pin, PinOff, Star, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useNavigationPreferences } from "@/hooks/useNavigationPreferences";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import Link from "next/link";

export function NavMain({
  items,
}: {
  items: {
    title: string;
    url: string;
    icon: LucideIcon;
    isActive?: boolean;
    color?: string;
    items?: {
      title: string;
      url: string;
    }[];
  }[];
}) {
  const pathname = usePathname();
  const { pinnedUrls, defaultUrl, togglePin, setStartupRoute } =
    useNavigationPreferences();

  const [pendingPin, setPendingPin] = useState<{
    url: string;
    title: string;
    action: "pin" | "unpin";
  } | null>(null);

  const flatItems = items.flatMap((item) => {
    const entries = [
      { title: item.title, url: item.url, icon: item.icon, color: item.color },
    ];
    if (item.items) {
      for (const sub of item.items) {
        entries.push({
          title: sub.title,
          url: sub.url,
          icon: item.icon,
          color: item.color,
        });
      }
    }
    return entries;
  });

  const pinnedEntries = pinnedUrls
    .map((url) => flatItems.find((entry) => entry.url === url))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const isActive = (url: string, hasChildren: boolean) => {
    if (hasChildren) {
      return pathname.startsWith(url);
    }
    return pathname === url;
  };

  const isSubItemActive = (url: string) => pathname === url;

  const getColorClass = (color?: string) => {
    const colorMap: Record<string, string> = {
      "blue-500": "text-blue-500 hover:text-blue-600",
      "green-500": "text-green-500 hover:text-green-600",
      "purple-500": "text-purple-500 hover:text-purple-600",
      "orange-500": "text-orange-500 hover:text-orange-600",
      "cyan-500": "text-cyan-500 hover:text-cyan-600",
      "red-500": "text-red-500 hover:text-red-600",
    };
    return color ? colorMap[color] || "" : "";
  };

  const requestPinToggle = (
    e: React.MouseEvent,
    url: string,
    title: string,
    isPinned: boolean
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setPendingPin({ url, title, action: isPinned ? "unpin" : "pin" });
  };

  const confirmPinToggle = () => {
    if (!pendingPin) return;
    togglePin(pendingPin.url);
    // If unpinning the current startup page, reset startup page back to Dashboard
    if (pendingPin.action === "unpin" && defaultUrl === pendingPin.url) {
      setStartupRoute("/");
    }
    setPendingPin(null);
  };

  return (
    <>
      {pinnedEntries.length > 0 && (
        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center justify-between">
            <span>Pinned</span>
            {defaultUrl === "/" && (
              <span className="text-[10px] font-normal text-muted-foreground">
                Start: Dashboard
              </span>
            )}
          </SidebarGroupLabel>
          <SidebarMenu>
            {pinnedEntries.map((entry) => {
              const isDefault = defaultUrl === entry.url;
              return (
                <SidebarMenuItem
                  key={`pinned-${entry.url}`}
                  className="group/pin"
                >
                  <SidebarMenuButton
                    asChild
                    tooltip={entry.title}
                    isActive={pathname === entry.url}
                    className="pr-14 transition-colors duration-150"
                  >
                    <Link href={entry.url}>
                      <entry.icon className={getColorClass(entry.color)} />
                      <span>{entry.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setStartupRoute(entry.url);
                      }}
                      title={
                        isDefault
                          ? "Startup page (click to reset to Dashboard)"
                          : "Open this page first on app launch"
                      }
                      className={`p-1 rounded hover:bg-sidebar-accent ${
                        isDefault
                          ? "text-amber-500"
                          : "text-muted-foreground opacity-0 group-hover/pin:opacity-100"
                      } transition-opacity`}
                    >
                      <Star
                        className="h-3.5 w-3.5"
                        fill={isDefault ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) =>
                        requestPinToggle(e, entry.url, entry.title, true)
                      }
                      title="Unpin"
                      className="p-1 rounded hover:bg-sidebar-accent text-muted-foreground opacity-0 group-hover/pin:opacity-100 transition-opacity"
                    >
                      <PinOff className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      )}

      <SidebarGroup>
        <SidebarGroupLabel>Platform</SidebarGroupLabel>
        <SidebarMenu>
          {items.map((item) => {
            const itemIsActive = isActive(item.url, !!item.items?.length);
            const isPinned = pinnedUrls.includes(item.url);

            return (
              <Collapsible
                key={item.title}
                asChild
                defaultOpen={itemIsActive || item.isActive}
              >
                <SidebarMenuItem className="group/nav">
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={itemIsActive}
                    className="transition-colors duration-150"
                  >
                    <Link href={item.url}>
                      <item.icon className={getColorClass(item.color)} />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {!item.items?.length && (
                    <button
                      type="button"
                      onClick={(e) =>
                        requestPinToggle(e, item.url, item.title, isPinned)
                      }
                      title={isPinned ? "Unpin" : "Pin to top"}
                      className={`absolute right-1.5 top-1.5 p-1 rounded hover:bg-sidebar-accent ${
                        isPinned
                          ? "text-primary"
                          : "text-muted-foreground opacity-0 group-hover/nav:opacity-100"
                      } transition-opacity`}
                    >
                      {isPinned ? (
                        <PinOff className="h-3.5 w-3.5" />
                      ) : (
                        <Pin className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  {item.items?.length ? (
                    <>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuAction className="data-[state=open]:rotate-90 transition-transform duration-150">
                          <ChevronRight />
                          <span className="sr-only">Toggle</span>
                        </SidebarMenuAction>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.items?.map((subItem) => {
                            const subPinned = pinnedUrls.includes(subItem.url);
                            return (
                              <SidebarMenuSubItem
                                key={subItem.title}
                                className="group/sub relative"
                              >
                                <SidebarMenuSubButton
                                  asChild
                                  isActive={isSubItemActive(subItem.url)}
                                  className="pr-8 transition-colors duration-150"
                                >
                                  <Link href={subItem.url}>
                                    <span>{subItem.title}</span>
                                  </Link>
                                </SidebarMenuSubButton>
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    requestPinToggle(
                                      e,
                                      subItem.url,
                                      subItem.title,
                                      subPinned
                                    )
                                  }
                                  title={subPinned ? "Unpin" : "Pin to top"}
                                  className={`absolute right-1 top-1 p-1 rounded hover:bg-sidebar-accent ${
                                    subPinned
                                      ? "text-primary"
                                      : "text-muted-foreground opacity-0 group-hover/sub:opacity-100"
                                  } transition-opacity`}
                                >
                                  {subPinned ? (
                                    <PinOff className="h-3 w-3" />
                                  ) : (
                                    <Pin className="h-3 w-3" />
                                  )}
                                </button>
                              </SidebarMenuSubItem>
                            );
                          })}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </>
                  ) : null}
                </SidebarMenuItem>
              </Collapsible>
            );
          })}
        </SidebarMenu>
      </SidebarGroup>

      <AlertDialog
        open={!!pendingPin}
        onOpenChange={(open) => !open && setPendingPin(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingPin?.action === "pin"
                ? `Pin "${pendingPin.title}" to top?`
                : `Unpin "${pendingPin?.title}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingPin?.action === "pin"
                ? "This page will be added to your Pinned shortcuts at the top of the sidebar."
                : "This page will be removed from your Pinned shortcuts."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPinToggle}>
              {pendingPin?.action === "pin" ? "Pin" : "Unpin"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
