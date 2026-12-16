"use client";
import { MoreVertical, MoveDown, MoveUp, RefreshCcw, Unplug, Wifi, WifiOff } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  usePowerSync,
  usePowerSyncStatus,
} from "@/lib/powersync/PowersyncProvider";

export default function ConnectionStatus() {
  const {
    connect,
    disconnect,
    reconnect,
    isConnecting,
    isConnected,
    powerSyncDb,
  } = usePowerSync();
  const { syncStatus } = usePowerSyncStatus();

  // Safely get status from PowerSync
  const status = powerSyncDb?.currentStatus;

  const refreshConnection = async () => {
    console.log("🔄 Refreshing connection...", syncStatus);
    await reconnect();
  };

  return (
    <div className="w-full px-3 py-2">
      <div className="flex items-center justify-between bg-muted rounded-lg px-3 py-2">
        {/* Data Flow Icons */}
        <div className="flex items-center gap-0.5">
          <MoveUp
            size={12}
            className={status?.dataFlowStatus?.uploading ? "text-blue-500" : "text-green-500"}
          />
          <MoveDown
            size={12}
            className={status?.dataFlowStatus?.downloading ? "text-blue-500" : "text-green-500"}
          />
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-1 flex-1 ml-1">
          {isConnected ? (
            <>
              <Wifi size={12} className="text-green-500" />
              <span className="text-green-600 text-xs font-medium">Online</span>
            </>
          ) : (
            <>
              <WifiOff size={12} className="text-orange-500" />
              <span className="text-orange-600 text-xs font-medium">Offline</span>
            </>
          )}
        </div>

        {/* Refresh Button */}
        <button
          onClick={refreshConnection}
          disabled={isConnecting}
          className="p-1 hover:bg-accent rounded transition-colors disabled:opacity-50 mr-1"
          title="Refresh"
        >
          <RefreshCcw
            className={`${isConnecting && "animate-spin"} text-foreground`}
            size={12}
          />
        </button>

        {/* Connect Button (when Offline) or 3-Dots Menu with Disconnect (when Online) */}
        {isConnected ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                disabled={isConnecting}
                className="p-1 hover:bg-accent rounded transition-colors disabled:opacity-50"
                title="Connection options"
                aria-label="Connection options"
              >
                <MoreVertical size={14} className="text-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={disconnect}
                className="text-orange-600 focus:text-orange-600 cursor-pointer"
              >
                <Unplug className="h-4 w-4 mr-2" />
                Disconnect
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <button
            onClick={refreshConnection}
            disabled={isConnecting}
            className="text-foreground text-xs px-2 py-1 bg-secondary rounded-sm hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            Connect
          </button>
        )}
      </div>
    </div>
  );
}