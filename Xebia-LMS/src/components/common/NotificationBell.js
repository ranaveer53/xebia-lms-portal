"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Clock } from "lucide-react";
import { useApp } from "../../lib/context";

export default function NotificationBell() {
  const router = useRouter();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleClickItem = async (notif) => {
    if (!notif.isRead) {
      await markNotificationRead(notif.id);
    }
    setOpen(false);
    if (notif.link) {
      router.push(notif.link);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="p-2 rounded-xl hover:bg-gray-100 text-foreground/70 hover:text-foreground relative transition-colors cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#FF6200] text-white text-[10px] font-black rounded-full flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-border rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-gray-50/70">
            <div>
              <span className="text-xs font-black text-foreground">Notifications</span>
              <span className="ml-2 text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                {unreadCount} unread
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
            {(!notifications || notifications.length === 0) ? (
              <div className="p-6 text-center text-xs text-text-muted font-medium">
                No notifications yet. Live updates appear here automatically.
              </div>
            ) : (
              notifications.slice(0, 15).map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => handleClickItem(notif)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex flex-col gap-1 cursor-pointer ${
                    notif.isRead ? "opacity-70" : "bg-primary/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-foreground line-clamp-1">
                      {notif.title}
                    </span>
                    {!notif.isRead && (
                      <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-text-muted leading-snug line-clamp-2">
                    {notif.message}
                  </p>
                  <span className="text-[10px] text-text-muted flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>{notif.createdAt ? new Date(notif.createdAt).toLocaleString() : "Recent"}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
