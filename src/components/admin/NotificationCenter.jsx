import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Check, MessageSquare, User, Clock } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function NotificationCenter() {
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["adminNotifications"],
    queryFn: async () => {
      // Get all models to fetch their notifications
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
    staleTime: 30 * 1000, // 30 seconds
  });

  const acknowledgeNotificationMutation = useMutation({
    mutationFn: async (notification) => {
      // Mark admin notification as read
      await base44.entities.Notification.update(notification.id, { is_read: true });
      
      // Create a response notification for the model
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

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const getNotificationIcon = (type) => {
    if (type.includes("feedback")) return <MessageSquare className="w-5 h-5" />;
    if (type.includes("update")) return <User className="w-5 h-5" />;
    return <Bell className="w-5 h-5" />;
  };

  return (
    <>
      <Card 
        className="rounded-2xl shadow-sm border border-[--border] cursor-pointer hover:shadow-md transition-shadow"
        onClick={() => setShowDialog(true)}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[--primary]" />
              <CardTitle className="text-lg font-semibold text-[--text-primary]">
                Notifications
              </CardTitle>
            </div>
            {unreadCount > 0 && (
              <Badge className="bg-red-500 text-white">
                {unreadCount}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {unreadCount === 0 ? (
            <p className="text-sm text-[--text-secondary] text-center py-4">
              All caught up! No new notifications
            </p>
          ) : (
            <div className="space-y-2">
              {notifications.filter(n => !n.is_read).slice(0, 3).map((notification) => (
                <div
                  key={notification.id}
                  className="p-3 bg-purple-50 rounded-xl border border-purple-100"
                >
                  <div className="flex items-start gap-2">
                    <div className="text-[--primary] mt-1">
                      {getNotificationIcon(notification.title)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[--text-primary] truncate">
                        {notification.modelName}: {notification.title}
                      </p>
                      <p className="text-xs text-[--text-secondary] mt-1 line-clamp-1">
                        {notification.body}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {unreadCount > 3 && (
                <p className="text-xs text-[--text-secondary] text-center pt-2">
                  +{unreadCount - 3} more notifications
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="rounded-2xl bg-white max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">All Notifications</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="text-center py-8">
                <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-[--text-secondary]">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <Card 
                  key={notification.id} 
                  className={`rounded-xl shadow-sm ${notification.is_read ? 'bg-gray-50' : 'bg-purple-50 border-purple-200'}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={`${notification.is_read ? 'text-gray-400' : 'text-[--primary]'} mt-1`}>
                          {getNotificationIcon(notification.title)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-[--text-primary]">
                              {notification.modelName}
                            </p>
                            {!notification.is_read && (
                              <Badge className="bg-red-500 text-white text-xs">New</Badge>
                            )}
                          </div>
                          <p className="text-sm font-medium text-[--text-primary] mb-1">
                            {notification.title}
                          </p>
                          <p className="text-sm text-[--text-secondary] mb-2">
                            {notification.body}
                          </p>
                          <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                            <Clock className="w-3 h-3" />
                            {format(new Date(notification.created_date), "dd MMM yyyy, HH:mm")}
                          </div>
                        </div>
                      </div>
                      {!notification.is_read && (
                        <Button
                          size="sm"
                          onClick={() => acknowledgeNotificationMutation.mutate(notification)}
                          disabled={acknowledgeNotificationMutation.isPending}
                          className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl flex-shrink-0"
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Accept
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}