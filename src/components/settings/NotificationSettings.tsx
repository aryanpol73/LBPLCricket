import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, MessageCircle, Megaphone, AlertTriangle, Play, Target, Trophy } from "lucide-react";
import { useNotificationSettings } from "@/hooks/useNotificationSettings";
import { Switch } from "@/components/ui/switch";

const NotificationSettings = () => {
  const navigate = useNavigate();
  const { settings, updateSetting, permission, isPermissionDenied } = useNotificationSettings();
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("dark");

  // Check if PWA mode and get theme
  useEffect(() => {
    const isPwa =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      (navigator as any).standalone === true ||
      new URLSearchParams(window.location.search).get("pwa") === "1";

    if (!isPwa) {
      navigate("/", { replace: true });
    }

    // Season 4 "Aurora Mix" is dark only
    setResolvedTheme("dark");
  }, [navigate]);

  const notifications = [
    {
      key: "matchReminders" as const,
      icon: Bell,
      label: "Match Reminders",
      description: "Get notified before matches start",
    },
    {
      key: "communityAlerts" as const,
      icon: MessageCircle,
      label: "Community Alerts",
      description: "New posts and replies in community",
    },
    {
      key: "generalAlerts" as const,
      icon: Megaphone,
      label: "General Alerts",
      description: "League updates and announcements",
    },
  ];

  const handleToggle = async (key: keyof typeof settings) => {
    const newValue = !settings[key];
    await updateSetting(key, newValue);
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background: resolvedTheme === "dark" 
          ? "linear-gradient(to bottom, #131038, #0D0B2A)" 
          : "linear-gradient(to bottom, #f8fafc, #e2e8f0)",
        animation: "slideInRight 0.3s ease-out forwards",
      }}
    >
      {/* Header */}
      <div 
        className="sticky top-0 z-50 backdrop-blur-sm border-b"
        style={{
          backgroundColor: resolvedTheme === "dark" ? "rgba(13, 11, 42, 0.95)" : "rgba(248, 250, 252, 0.95)",
          borderColor: resolvedTheme === "dark" ? "rgba(138, 63, 224, 0.2)" : "rgba(0, 0, 0, 0.1)",
        }}
      >
        <div className="flex items-center gap-4 px-4 py-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={24} className={resolvedTheme === "dark" ? "text-white" : "text-gray-900"} />
          </button>
          <h1 className={`text-xl font-bold ${resolvedTheme === "dark" ? "text-white" : "text-gray-900"}`}>
            Notifications
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6 space-y-6 pb-24">
        {/* Permission Warning */}
        {isPermissionDenied && (
          <div 
            className="rounded-xl p-4 border flex items-start gap-3"
            style={{
              backgroundColor: "rgba(224, 35, 78, 0.1)",
              borderColor: "rgba(224, 35, 78, 0.3)",
            }}
          >
            <AlertTriangle size={20} className="text-s4-coral flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-s4-coral font-medium text-sm">Notifications Blocked</p>
              <p className={`text-sm mt-1 ${resolvedTheme === "dark" ? "text-muted-foreground" : "text-gray-600"}`}>
                You've blocked notifications. Please enable them in your device settings to receive alerts.
              </p>
            </div>
          </div>
        )}

        <div>
          <h2 
            className="text-sm font-semibold uppercase tracking-wider mb-3 px-1"
            style={{ color: "hsl(var(--s4-lilac))" }}
          >
            Push Notifications
          </h2>
          <div 
            className="rounded-xl overflow-hidden border"
            style={{
              backgroundColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.02)",
              borderColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
            }}
          >
            {notifications.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.key}
                  className={`flex items-center gap-4 px-4 py-4 ${
                    index !== notifications.length - 1 ? "border-b" : ""
                  }`}
                  style={{
                    borderColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
                    opacity: isPermissionDenied ? 0.5 : 1,
                  }}
                >
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: "rgba(138, 63, 224, 0.1)" }}
                  >
                    <Icon size={20} style={{ color: "hsl(var(--s4-lilac))" }} />
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${resolvedTheme === "dark" ? "text-white" : "text-gray-900"}`}>
                      {item.label}
                    </p>
                    <p className={resolvedTheme === "dark" ? "text-muted-foreground" : "text-gray-600"} style={{ fontSize: "0.875rem" }}>
                      {item.description}
                    </p>
                  </div>
                  <Switch
                    checked={settings[item.key]}
                    onCheckedChange={() => handleToggle(item.key)}
                    disabled={isPermissionDenied}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Match reminder sub-toggles — only visible when match reminders are on */}
        {settings.matchReminders && (
          <div style={{ animation: "slideInRight 0.25s ease-out forwards" }}>
            <h2
              className="text-sm font-semibold uppercase tracking-wider mb-3 px-1"
              style={{ color: "hsl(var(--s4-lilac))" }}
            >
              Match Reminder Details
            </h2>
            <div
              className="rounded-xl overflow-hidden border"
              style={{
                backgroundColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.02)",
                borderColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
              }}
            >
              {[
                { key: "matchStartReminder" as const, icon: Play, label: "Match Start", description: "Notify 15 mins before kickoff" },
                { key: "wicketAlerts" as const, icon: Target, label: "Wicket Alerts", description: "Get pinged for every wicket" },
                { key: "resultAlerts" as const, icon: Trophy, label: "Result Alerts", description: "Final score when match ends" },
              ].map((item, index, arr) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    className={`flex items-center gap-4 px-4 py-4 ${index !== arr.length - 1 ? "border-b" : ""}`}
                    style={{
                      borderColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
                      opacity: isPermissionDenied ? 0.5 : 1,
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: "rgba(138, 63, 224, 0.1)" }}
                    >
                      <Icon size={20} style={{ color: "hsl(var(--s4-lilac))" }} />
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium ${resolvedTheme === "dark" ? "text-white" : "text-gray-900"}`}>
                        {item.label}
                      </p>
                      <p className={resolvedTheme === "dark" ? "text-muted-foreground" : "text-gray-600"} style={{ fontSize: "0.875rem" }}>
                        {item.description}
                      </p>
                    </div>
                    <Switch
                      checked={settings[item.key]}
                      onCheckedChange={() => handleToggle(item.key)}
                      disabled={isPermissionDenied}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Status Info */}
        <div 
          className="rounded-xl p-4 border"
          style={{
            backgroundColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.02)",
            borderColor: resolvedTheme === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
          }}
        >
          <p className={`text-sm ${resolvedTheme === "dark" ? "text-muted-foreground" : "text-gray-600"}`}>
            Permission status: {" "}
            <span 
              className="font-medium"
              style={{ 
                color: permission === "granted" ? "hsl(var(--s4-mint))" : permission === "denied" ? "hsl(var(--s4-coral))" : "hsl(var(--s4-lilac))" 
              }}
            >
              {permission === "granted" ? "Allowed" : permission === "denied" ? "Blocked" : "Not set"}
            </span>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};

export default NotificationSettings;
