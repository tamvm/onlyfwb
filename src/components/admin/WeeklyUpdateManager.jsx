
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Megaphone, Plus, Pencil, Trash2, Upload, ChevronDown } from "lucide-react";
import { format } from "date-fns";

export default function WeeklyUpdateManager() {
  const [showDialog, setShowDialog] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    publish_at: "",
    attachments: []
  });

  const queryClient = useQueryClient();

  const { data: updates = [] } = useQuery({
    queryKey: ["weeklyUpdates"],
    queryFn: () => base44.entities.WeeklyUpdate.list("-created_date"),
    staleTime: 2 * 60 * 1000,
  });

  const { data: models = [] } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list(),
    staleTime: 5 * 60 * 1000,
  });

  const createUpdateMutation = useMutation({
    mutationFn: async (data) => {
      console.log("=== STARTING WEEKLY UPDATE CREATION ===");
      
      // Get all models FIRST
      const allModels = await base44.entities.Model.list();
      console.log("Total models found:", allModels.length);
      console.log("Model IDs:", allModels.map(m => ({ id: m.id, name: m.display_name })));
      
      // Check if we have 4 or more updates, delete the oldest ones
      if (updates.length >= 4) {
        console.log("Cleaning up old updates...");
        const sortedUpdates = [...updates].sort((a, b) => 
          new Date(a.created_date) - new Date(b.created_date)
        );
        const toDelete = sortedUpdates.slice(0, updates.length - 3);
        
        for (const oldUpdate of toDelete) {
          const assignments = await base44.entities.WeeklyUpdateAssignment.filter({
            weekly_update_id: oldUpdate.id
          });
          await Promise.all(assignments.map(a => base44.entities.WeeklyUpdateAssignment.delete(a.id)));
          await base44.entities.WeeklyUpdate.delete(oldUpdate.id);
        }
        console.log("Cleaned up", toDelete.length, "old updates");
      }

      // Create the weekly update
      const update = await base44.entities.WeeklyUpdate.create({
        title: data.title,
        body: data.body,
        publish_at: data.publish_at || new Date().toISOString(),
        audience: "all",
        attachments: data.attachments || []
      });
      
      console.log("Weekly update created with ID:", update.id);
      
      // Create assignments for ALL models
      console.log("Creating assignments for", allModels.length, "models...");
      const assignmentResults = [];
      
      for (const model of allModels) {
        try {
          const assignment = await base44.entities.WeeklyUpdateAssignment.create({
            weekly_update_id: update.id,
            model_id: model.id,
            delivered_at: new Date().toISOString()
          });
          assignmentResults.push({ model: model.display_name, success: true, id: assignment.id });
          console.log("✓ Assignment created for:", model.display_name, "- ID:", assignment.id);
        } catch (error) {
          assignmentResults.push({ model: model.display_name, success: false, error: error.message });
          console.error("✗ Failed to create assignment for", model.display_name, ":", error);
        }
      }
      
      console.log("Assignment summary:", assignmentResults);
      
      // Create notifications for ALL models
      console.log("Creating notifications for", allModels.length, "models...");
      const notificationResults = [];
      
      for (const model of allModels) {
        try {
          await base44.entities.Notification.create({
            model_id: model.id,
            type: "weekly_update",
            title: "New Weekly Update",
            body: data.title,
            is_read: false
          });
          notificationResults.push({ model: model.display_name, success: true });
          console.log("✓ Notification created for:", model.display_name);
        } catch (error) {
          notificationResults.push({ model: model.display_name, success: false, error: error.message });
          console.error("✗ Failed to create notification for", model.display_name, ":", error);
        }
      }
      
      console.log("Notification summary:", notificationResults);
      console.log("=== WEEKLY UPDATE CREATION COMPLETE ===");
      
      return { update, assignmentResults, notificationResults };
    },
    onSuccess: (result) => {
      console.log("Invalidating queries...");
      queryClient.invalidateQueries({ queryKey: ["weeklyUpdates"] });
      queryClient.invalidateQueries({ queryKey: ["weeklyUpdate"] });
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
      console.log("Success! Created assignments for", result.assignmentResults.length, "models");
      handleCloseDialog();
    },
    onError: (error) => {
      console.error("Failed to create weekly update:", error);
    }
  });

  const updateUpdateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      await base44.entities.WeeklyUpdate.update(id, {
        title: data.title,
        body: data.body,
        publish_at: data.publish_at || new Date().toISOString(),
        audience: "all",
        attachments: data.attachments || []
      });
      
      // Get existing assignments
      const existingAssignments = await base44.entities.WeeklyUpdateAssignment.filter({
        weekly_update_id: id
      });
      const assignedModelIds = existingAssignments.map(a => a.model_id);
      
      // Get all models fresh
      const allModels = await base44.entities.Model.list();
      
      // Create assignments for models that don't have one yet
      for (const model of allModels) {
        if (!assignedModelIds.includes(model.id)) {
          await base44.entities.WeeklyUpdateAssignment.create({
            weekly_update_id: id,
            model_id: model.id,
            delivered_at: new Date().toISOString()
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weeklyUpdates"] });
      queryClient.invalidateQueries({ queryKey: ["weeklyUpdate"] });
      handleCloseDialog();
    }
  });

  const deleteUpdateMutation = useMutation({
    mutationFn: async (id) => {
      const assignments = await base44.entities.WeeklyUpdateAssignment.filter({
        weekly_update_id: id
      });
      await Promise.all(assignments.map(a => base44.entities.WeeklyUpdateAssignment.delete(a.id)));
      await base44.entities.WeeklyUpdate.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weeklyUpdates"] });
      queryClient.invalidateQueries({ queryKey: ["weeklyUpdate"] });
    }
  });

  const handleEdit = (update) => {
    setEditingUpdate(update);
    setFormData({
      title: update.title,
      body: update.body,
      publish_at: update.publish_at ? update.publish_at.split('T')[0] : "",
      attachments: update.attachments || []
    });
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingUpdate(null);
    setFormData({
      title: "",
      body: "",
      publish_at: "",
      attachments: []
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({
        ...formData,
        attachments: [...formData.attachments, file_url]
      });
    } catch (error) {
      console.error("Error uploading file:", error);
    }
    setUploadingFile(false);
  };

  const handleSubmit = () => {
    const submitData = {
      title: formData.title,
      body: formData.body,
      publish_at: formData.publish_at ? new Date(formData.publish_at).toISOString() : new Date().toISOString(),
      attachments: formData.attachments
    };

    if (editingUpdate) {
      updateUpdateMutation.mutate({ id: editingUpdate.id, data: submitData });
    } else {
      createUpdateMutation.mutate(submitData);
    }
  };

  const currentUpdate = updates[0];
  const previousUpdates = updates.slice(1, 4);

  return (
    <>
      <Card className="rounded-2xl shadow-sm border border-[--border]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[--primary]" />
              <CardTitle className="text-lg font-semibold text-[--text-primary]">
                Weekly Updates
              </CardTitle>
            </div>
            <Button
              size="sm"
              onClick={() => setShowDialog(true)}
              className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
            >
              <Plus className="w-4 h-4 mr-1" />
              Create Update
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentUpdate ? (
            <div>
              <h4 className="text-sm font-medium text-[--text-secondary] mb-2">Current Update</h4>
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-100">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-[--text-primary] mb-1">{currentUpdate.title}</h4>
                    <p className="text-sm text-[--text-secondary] line-clamp-2 mb-2">
                      {currentUpdate.body}
                    </p>
                    <p className="text-xs text-[--text-secondary]">
                      {format(new Date(currentUpdate.publish_at || currentUpdate.created_date), "dd MMM yyyy")}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(currentUpdate)}
                      className="h-8 w-8 p-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteUpdateMutation.mutate(currentUpdate.id)}
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[--text-secondary] text-center py-4">
              No weekly updates yet
            </p>
          )}

          {previousUpdates.length > 0 && (
            <Collapsible open={previousOpen} onOpenChange={setPreviousOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="w-full rounded-xl flex items-center justify-between">
                  <span>Previous Updates ({previousUpdates.length})</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${previousOpen ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2 mt-2">
                {previousUpdates.map((update) => (
                  <div
                    key={update.id}
                    className="p-3 bg-gray-50 rounded-xl border border-gray-100"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm text-[--text-primary] mb-1">{update.title}</h4>
                        <p className="text-xs text-[--text-secondary] line-clamp-1 mb-1">
                          {update.body}
                        </p>
                        <p className="text-xs text-[--text-secondary]">
                          {format(new Date(update.publish_at || update.created_date), "dd MMM yyyy")}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(update)}
                          className="h-7 w-7 p-0"
                        >
                          <Pencil className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteUpdateMutation.mutate(update.id)}
                          className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          )}
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={handleCloseDialog}>
        <DialogContent className="rounded-2xl bg-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">
              {editingUpdate ? "Edit Weekly Update" : "Create Weekly Update"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="This week's highlights..."
                className="rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                value={formData.body}
                onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                placeholder="Share important updates with your models..."
                className="rounded-xl resize-none"
                rows={6}
              />
            </div>
            <div>
              <Label htmlFor="publish_at">Publish Date</Label>
              <Input
                id="publish_at"
                type="date"
                value={formData.publish_at}
                onChange={(e) => setFormData({ ...formData, publish_at: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div>
              <Label>Attachments</Label>
              <div className="space-y-2">
                {formData.attachments.map((url, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <span className="flex-1 truncate">{url.split('/').pop()}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setFormData({
                        ...formData,
                        attachments: formData.attachments.filter((_, i) => i !== index)
                      })}
                      className="h-7 w-7 p-0 text-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
                <label htmlFor="file-upload">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploadingFile}
                    className="rounded-xl w-full"
                    onClick={() => document.getElementById('file-upload').click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploadingFile ? "Uploading..." : "Add Attachment"}
                  </Button>
                  <input
                    id="file-upload"
                    type="file"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={!formData.title || !formData.body || createUpdateMutation.isPending || updateUpdateMutation.isPending}
              className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
            >
              {editingUpdate ? "Update" : "Create"} Weekly Update
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
