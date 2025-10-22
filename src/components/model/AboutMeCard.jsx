import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pencil, Save, X } from "lucide-react";

export default function AboutMeCard({ modelId }) {
  const [isEditing, setIsEditing] = useState(false);
  const [aboutText, setAboutText] = useState("");
  const [model, setModel] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    loadModel();
  }, [modelId]);

  const loadModel = async () => {
    try {
      const models = await base44.entities.Model.list();
      const modelData = models.find(m => m.id === modelId);
      if (modelData) {
        setModel(modelData);
        setAboutText(modelData.about_me || "");
      }
    } catch (error) {
      console.error("Error loading model:", error);
    }
  };

  const updateAboutMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.Model.update(modelId, data);
      
      // Create notification for admin if content was added/changed
      if (data.about_me && data.about_me !== model?.about_me) {
        await base44.entities.Notification.create({
          model_id: modelId,
          type: "admin_alert",
          title: "Profile Updated",
          body: `Updated their About Me section: "${data.about_me.substring(0, 80)}${data.about_me.length > 80 ? '...' : ''}"`,
          is_read: false
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["adminNotifications"] });
      setIsEditing(false);
      loadModel();
    }
  });

  const handleSave = () => {
    updateAboutMutation.mutate({ about_me: aboutText });
  };

  const handleCancel = () => {
    setAboutText(model?.about_me || "");
    setIsEditing(false);
  };

  return (
    <Card className="bg-white rounded-2xl shadow-sm border border-[--border]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-[--text-primary]">
            About Me
          </CardTitle>
          {!isEditing && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditing(true)}
              className="rounded-xl"
            >
              <Pencil className="w-4 h-4 mr-1" />
              Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isEditing ? (
          <div className="space-y-3">
            <Textarea
              value={aboutText}
              onChange={(e) => setAboutText(e.target.value)}
              placeholder="Tell everyone about yourself..."
              className="rounded-xl resize-none min-h-[120px]"
              rows={6}
            />
            <div className="flex gap-2">
              <Button
                onClick={handleSave}
                disabled={updateAboutMutation.isPending}
                className="flex-1 bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
              <Button
                onClick={handleCancel}
                variant="outline"
                className="flex-1 rounded-xl"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[--text-secondary] whitespace-pre-wrap">
            {model?.about_me || "No information yet. Click Edit to add details about yourself."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}