import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Megaphone, Calendar, ExternalLink, Maximize2 } from "lucide-react";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";

export default function WeeklyUpdateCard({ modelId }) {
  const [showExpandedDialog, setShowExpandedDialog] = useState(false);

  const { data: weeklyUpdate, isLoading } = useQuery({
    queryKey: ["weeklyUpdate", modelId],
    queryFn: async () => {
      const assignments = await base44.entities.WeeklyUpdateAssignment.filter({ 
        model_id: modelId 
      });
      
      if (assignments.length === 0) return null;
      
      const latest = assignments.sort((a, b) => 
        new Date(b.delivered_at) - new Date(a.delivered_at)
      )[0];
      
      const allUpdates = await base44.entities.WeeklyUpdate.list();
      const update = allUpdates.find(u => u.id === latest.weekly_update_id);
      
      return update || null;
    },
    initialData: null,
    staleTime: 0,
    refetchInterval: 10000,
    enabled: !!modelId,
  });

  if (isLoading) {
    return (
      <Card className="bg-white rounded-2xl shadow-sm border border-[--border] h-full flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-[--text-primary]">
            Weekly Update
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center">
          <p className="text-sm text-[--text-secondary]">
            Loading...
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!weeklyUpdate) {
    return (
      <Card className="bg-white rounded-2xl shadow-sm border border-[--border] h-full flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-[--text-primary]">
            Weekly Update
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center">
          <p className="text-sm text-[--text-secondary]">
            No updates this week
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-gradient-to-br from-indigo-50 to-white rounded-2xl shadow-sm border border-indigo-100 h-full flex flex-col">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[--primary]" />
              <CardTitle className="text-lg font-semibold text-[--text-primary]">
                Weekly Update
              </CardTitle>
            </div>
            <Badge variant="secondary" className="bg-purple-100 text-[--primary]">
              New
            </Badge>
          </div>
          <div className="flex items-center gap-1 text-xs text-[--text-secondary] mt-1">
            <Calendar className="w-3 h-3" />
            {format(new Date(weeklyUpdate.publish_at || weeklyUpdate.created_date), "dd MMM yyyy")}
          </div>
        </CardHeader>
        <CardContent className="space-y-3 flex-1 flex flex-col relative">
          <p className="text-lg font-semibold text-[--text-primary]">
            {weeklyUpdate.title}
          </p>
          <div className="flex-1 overflow-hidden relative pb-8">
            <p className="text-sm text-[--text-primary] whitespace-pre-wrap line-clamp-3">
              {weeklyUpdate.body}
            </p>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setShowExpandedDialog(true)}
              className="absolute bottom-0 right-0 h-6 w-6 rounded-lg hover:bg-indigo-100"
            >
              <Maximize2 className="w-3 h-3 text-[--text-secondary]" />
            </Button>
          </div>
          {weeklyUpdate.attachments && weeklyUpdate.attachments.length > 0 && (
            <div className="space-y-2 pt-2 border-t">
              {weeklyUpdate.attachments.map((url, index) => (
                <a
                  key={index}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-[--primary] hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  Attachment {index + 1}
                </a>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Expanded Dialog */}
      <Dialog open={showExpandedDialog} onOpenChange={setShowExpandedDialog}>
        <DialogContent className="rounded-2xl bg-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">
              Weekly Update
            </DialogTitle>
            <div className="flex items-center gap-1 text-xs text-[--text-secondary] mt-1">
              <Calendar className="w-3 h-3" />
              {format(new Date(weeklyUpdate.publish_at || weeklyUpdate.created_date), "dd MMM yyyy")}
            </div>
          </DialogHeader>
          <ScrollArea className="max-h-[500px]">
            <div className="space-y-4 p-4">
              <p className="text-lg font-semibold text-[--text-primary]">
                {weeklyUpdate.title}
              </p>
              <p className="text-sm text-[--text-primary] whitespace-pre-wrap">
                {weeklyUpdate.body}
              </p>
              {weeklyUpdate.attachments && weeklyUpdate.attachments.length > 0 && (
                <div className="space-y-2 pt-4 border-t">
                  <p className="text-sm font-medium text-[--text-primary]">Attachments:</p>
                  {weeklyUpdate.attachments.map((url, index) => (
                    <a
                      key={index}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-[--primary] hover:underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Attachment {index + 1}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}