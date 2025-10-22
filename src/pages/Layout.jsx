

import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";
import { Bell, Menu, Home, Users, FileText, Calendar, Video, FolderOpen, BookOpen, BarChart3, Settings, Plug, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewingModelName, setViewingModelName] = useState(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [agency, setAgency] = useState(null);
  const [membership, setMembership] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false); // New state for isAdmin
  const location = useLocation();
  const queryClient = useQueryClient();

  // Check URL params synchronously
  const urlParams = new URLSearchParams(location.search);
  const modelIdInUrl = urlParams.get('model_id');
  
  // Determine menu based on current page name - this is synchronous and stable
  const isAdminPage = currentPageName?.startsWith('Admin');
  const isModelPage = currentPageName?.startsWith('Model');
  const isViewingModelDashboard = isModelPage && !!modelIdInUrl;

  useEffect(() => {
    loadUser();
    loadAgency();
  }, []);

  useEffect(() => {
    if (modelIdInUrl) {
      loadModelName(modelIdInUrl);
    } else {
      setViewingModelName(null);
    }
  }, [modelIdInUrl]);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const loadAgency = async () => {
    try {
      const currentUser = await base44.auth.me();
      const memberships = await base44.entities.AgencyMembership.filter({ user_id: currentUser.id });
      
      if (memberships.length > 0) {
        setMembership(memberships[0]);
        const userMembership = memberships[0];
        const isAdminRole = userMembership.role === "owner" || userMembership.role === "admin" || userMembership.role === "staff";
        setIsAdmin(currentUser.role === "admin" || isAdminRole); // Set isAdmin here
        
        const agencies = await base44.entities.Agency.list();
        const userAgency = agencies.find(a => a.id === memberships[0].agency_id);
        if (userAgency) {
          setAgency(userAgency);
        }
      } else {
        setIsAdmin(currentUser.role === "admin"); // Set isAdmin here even if no membership
      }
    } catch (error) {
      console.error("Error loading agency:", error);
    }
  };

  const loadModelName = async (modelId) => {
    try {
      const models = await base44.entities.Model.list();
      const model = models.find(m => m.id === modelId);
      setViewingModelName(model?.display_name || null);
    } catch (error) {
      console.error("Error loading model:", error);
      setViewingModelName(null);
    }
  };

  // const isAdmin = user?.role === "admin" || membership?.role === "owner" || membership?.role === "admin" || membership?.role === "staff"; // This line is removed, now using state
  const isModel = membership?.role === "model"; // This remains, it's about model access, not admin notifications

  const { data: notifications = [] } = useQuery({
    queryKey: ["adminNotifications"],
    queryFn: async () => {
      if (!isAdmin) return []; // Use the isAdmin state
      
      const models = await base44.entities.Model.list();
      const allNotifications = [];
      
      for (const model of models) {
        const modelNotifs = await base44.entities.Notification.filter({
          model_id: model.id,
          type: "admin_alert"
        });
        allNotifications.push(...modelNotifs.map(n => ({ ...n, modelName: model.display_name })));
      }
      
      return allNotifications.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
    },
    enabled: isAdmin, // Use the isAdmin state
    staleTime: 30 * 1000,
    refetchInterval: 30000,
    keepPreviousData: true, // Keep previous data to prevent flickering
  });

  const unreadNotifications = notifications.filter(n => !n.is_read);

  const acknowledgeNotificationMutation = useMutation({
    mutationFn: async (notification) => {
      await base44.entities.Notification.update(notification.id, { is_read: true });
      
      await base44.entities.Notification.create({
        model_id: notification.model_id,
        type: "admin_response",
        title: "Admin Acknowledged",
        body: `We've seen your ${notification.title.toLowerCase()} and will respond soon.`,
        is_read: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminNotifications"] });
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
    }
  });

  const modelNavItems = [
    { name: "Dashboard", icon: Home, path: isViewingModelDashboard ? "ModelDashboardView" : "ModelDashboard" },
    { name: "Schedule", icon: Calendar, path: "ModelSchedule" },
    { name: "Invoices", icon: FileText, path: "ModelInvoices" },
    { name: "Viral Videos", icon: Video, path: "ModelViralVideos" },
    { name: "Documents", icon: FolderOpen, path: "ModelDocuments" },
    { name: "Resources", icon: BookOpen, path: "ModelResources" },
    { name: "Analytics", icon: BarChart3, path: "ModelAnalytics" },
    { name: "Settings", icon: Settings, path: "ModelSettings" },
  ];

  const adminNavItems = [
    { name: "Dashboard", icon: Home, path: "AdminDashboard" },
    { name: "Models", icon: Users, path: "AdminModels" },
    { name: "Schedules", icon: Calendar, path: "AdminSchedules" },
    { name: "Invoices", icon: FileText, path: "AdminInvoices" },
    { name: "Viral Videos", icon: Video, path: "AdminViralVideos" },
    { name: "Documents", icon: FolderOpen, path: "AdminDocuments" },
    { name: "Resources", icon: BookOpen, path: "AdminResources" },
    { name: "Analytics", icon: BarChart3, path: "AdminAnalytics" },
    { name: "Integrations", icon: Plug, path: "AdminIntegrations" },
    { name: "Settings", icon: Settings, path: "AdminSettings" },
  ];

  // Use page name to determine menu - this is stable and won't flicker
  const navItems = isAdminPage ? adminNavItems : modelNavItems;

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  const handleNavClick = (path) => {
    if (isViewingModelDashboard && modelIdInUrl) {
      return createPageUrl(`${path}?model_id=${modelIdInUrl}`);
    }
    return createPageUrl(path);
  };

  const accentColor = agency?.accent_hex || "#8b5cf6";
  const agencyName = agency?.name || "ONLYFWB";

  return (
    <div className="min-h-screen bg-[--background] flex">
      <style>{`
        :root {
          --background: #f8f9fa;
          --primary: ${accentColor};
          --primary-dark: ${accentColor}dd;
          --text-primary: #1f2937;
          --text-secondary: #6b7280;
          --border: #e5e7eb;
        }
      `}</style>

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[--border] transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-[--border]">
            {agency?.logo_url ? (
              <img src={agency.logo_url} alt={agencyName} className="h-8 mb-2" />
            ) : (
              <h1 className="text-2xl font-bold text-[--primary]">{agencyName}</h1>
            )}
            <p className="text-[10px] text-[--text-secondary] mt-1">
              Powered by ONLYFWB
            </p>
            <Badge className="mt-2 bg-purple-100 text-[--primary] border-none">
              {isAdminPage ? "Admin Portal" : "Model Portal"}
            </Badge>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPageName === item.path;
              return (
                <Link
                  key={item.path}
                  to={handleNavClick(item.path)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-purple-50 text-[--primary] font-medium'
                      : 'text-[--text-secondary] hover:bg-gray-50'
                  }`}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[--border]">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-[--text-primary]">
                  {agencyName}
                </p>
                {viewingModelName && isViewingModelDashboard && (
                  <p className="text-xs text-[--text-secondary]">
                    Viewing: {viewingModelName}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Popover open={notificationOpen} onOpenChange={setNotificationOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 relative"
                      >
                        <Bell className="w-4 h-4" />
                        {unreadNotifications.length > 0 && (
                          <Badge className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center p-0 bg-red-500 text-white text-[8px]">
                            {unreadNotifications.length}
                          </Badge>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0 bg-white rounded-xl" align="end">
                      <div className="p-4 border-b border-[--border]">
                        <h3 className="font-semibold text-[--text-primary]">Notifications</h3>
                      </div>
                      <ScrollArea className="h-[400px]">
                        <div className="p-2">
                          {unreadNotifications.length === 0 ? (
                            <p className="text-sm text-[--text-secondary] text-center py-8">
                              No new notifications
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {unreadNotifications.slice(0, 5).map((notification) => (
                                <div
                                  key={notification.id}
                                  className="p-3 bg-purple-50 rounded-xl border border-purple-100 hover:bg-purple-100 transition-colors"
                                >
                                  <div className="flex items-start justify-between gap-2 mb-1">
                                    <div className="flex-1 min-w-0">
                                      <p className="text-xs font-semibold text-[--primary]">
                                        {notification.modelName}
                                      </p>
                                      <p className="text-sm font-medium text-[--text-primary] truncate">
                                        {notification.title}
                                      </p>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        acknowledgeNotificationMutation.mutate(notification);
                                      }}
                                      className="h-6 w-6 p-0 flex-shrink-0"
                                    >
                                      <Check className="w-3 h-3" />
                                    </Button>
                                  </div>
                                  <p className="text-xs text-[--text-secondary] line-clamp-2 mb-1">
                                    {notification.body}
                                  </p>
                                  <p className="text-xs text-[--text-secondary]">
                                    {format(new Date(notification.created_date), "dd MMM, HH:mm")}
                                  </p>
                                </div>
                              ))}
                              {unreadNotifications.length > 5 && (
                                <p className="text-xs text-[--text-secondary] text-center py-2">
                                  +{unreadNotifications.length - 5} more notifications
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </PopoverContent>
                  </Popover>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 lg:hidden"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <Menu className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full rounded-xl"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 lg:ml-64">
        <div className="lg:hidden p-4 bg-white border-b border-[--border]">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSidebarOpen(true)}
            className="rounded-xl"
          >
            <Menu className="w-5 h-5" />
          </Button>
        </div>
        <main className="p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

