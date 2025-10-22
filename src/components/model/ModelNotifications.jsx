import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Clock, Maximize2, Trash2 } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function ModelNotifications({ modelId }) {
  const [showExpandedView, setShowExpandedView] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["modelNotifications", modelId],
    queryFn: () => base44.entities.Notification.filter({ 
      model_id: modelId,
      type: "admin_response"
    }, "-created_date"),
    enabled: !!modelId,
    staleTime: 30 * 1000,
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: (id) => base44.entities.Notification.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
    }
  });

  const unreadNotifications = notifications.filter(n => !n.is_read);

  return (
    <>
      <Card className="bg-white rounded-2xl shadow-sm border border-[--border] h-full flex flex-col relative">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[--primary]" />
              <CardTitle className="text-lg font-semibold text-[--text-primary]">
                Admin Updates
              </CardTitle>
            </div>
            {unreadNotifications.length > 0 && (
              <Badge className="bg-blue-500 text-white">
                {unreadNotifications.length}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col relative">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              {unreadNotifications.length === 0 ? (
                <p className="text-sm text-[--text-secondary] text-center py-8">
                  No new updates
                </p>
              ) : (
                <>
                  {unreadNotifications.slice(0, 2).map((notification) => (
                    <div
                      key={notification.id}
                      className="p-3 bg-blue-50 rounded-xl border border-blue-200"
                    >
                      <p className="text-sm font-medium text-[--text-primary] line-clamp-1 mb-1">
                        {notification.title}
                      </p>
                      <p className="text-xs text-[--text-secondary] line-clamp-2 mb-1">
                        {notification.body}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                        <Clock className="w-3 h-3" />
                        {format(new Date(notification.created_date), "dd MMM")}
                      </div>
                    </div>
                  ))}
                  {unreadNotifications.length > 2 && (
                    <p className="text-xs text-[--text-secondary] text-center pt-2">
                      +{unreadNotifications.length - 2} more updates
                    </p>
                  )}
                </>
              )}
            </div>
          </ScrollArea>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setShowExpandedView(true)}
            className="absolute bottom-2 right-2 h-6 w-6 rounded-lg hover:bg-gray-100"
          >
            <Maximize2 className="w-3 h-3 text-[--text-secondary]" />
          </Button>
        </CardContent>
      </Card>

      <Dialog open={showExpandedView} onOpenChange={setShowExpandedView}>
        <DialogContent className="rounded-2xl bg-white max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">Admin Updates</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <p className="text-sm text-[--text-secondary] text-center py-8">
                  No updates yet
                </p>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 rounded-xl ${
                      notification.is_read ? "bg-gray-50" : "bg-blue-50 border border-blue-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-medium text-[--text-primary]">
                        {notification.title}
                      </p>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteNotificationMutation.mutate(notification.id)}
                        className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                    <p className="text-sm text-[--text-secondary] mb-2 whitespace-pre-wrap">
                      {notification.body}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                      <Clock className="w-3 h-3" />
                      {format(new Date(notification.created_date), "dd MMM yyyy, HH:mm")}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}