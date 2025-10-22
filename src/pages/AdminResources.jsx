import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BookOpen, Plus, Trash2, Upload, FileText, Video, File } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

export default function AdminResources() {
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [resourceToDelete, setResourceToDelete] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    file_url: "",
    category: "general",
    visibility: "all_models"
  });

  const queryClient = useQueryClient();

  const { data: resources, isLoading } = useQuery({
    queryKey: ["resources"],
    queryFn: () => base44.entities.Resource.list("-created_date"),
    initialData: []
  });

  const createResourceMutation = useMutation({
    mutationFn: (data) => base44.entities.Resource.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      handleCloseDialog();
    }
  });

  const deleteResourceMutation = useMutation({
    mutationFn: (id) => base44.entities.Resource.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      setShowDeleteDialog(false);
      setResourceToDelete(null);
    }
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, file_url: result.file_url });
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Failed to upload file. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (resource) => {
    setResourceToDelete(resource);
    setShowDeleteDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setFormData({
      title: "",
      body: "",
      file_url: "",
      category: "general",
      visibility: "all_models"
    });
  };

  const handleSubmit = () => {
    createResourceMutation.mutate(formData);
  };

  const getFileIcon = (url) => {
    if (!url) return <FileText className="w-5 h-5" />;
    if (url.includes('.mp4') || url.includes('.mov') || url.includes('video')) {
      return <Video className="w-5 h-5" />;
    }
    if (url.includes('.pdf')) {
      return <FileText className="w-5 h-5" />;
    }
    return <File className="w-5 h-5" />;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[--primary]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Resources</h1>
            <p className="text-[--text-secondary]">Share guides, SOPs, and training materials with all models</p>
          </div>
          <Button
            onClick={() => setShowDialog(true)}
            className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Resource
          </Button>
        </div>

        {resources.length === 0 ? (
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardContent className="py-16 text-center">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold text-[--text-primary] mb-2">No resources yet</h3>
              <p className="text-[--text-secondary] mb-4">
                Create guides, SOPs, and training materials to share with your models
              </p>
              <Button
                onClick={() => setShowDialog(true)}
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Resource
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {resources.map((resource) => (
              <Card key={resource.id} className="rounded-2xl shadow-sm border border-[--border] hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-[--primary]">
                        {getFileIcon(resource.file_url)}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-[--text-primary] mb-2">{resource.title}</h3>
                        {resource.body && (
                          <p className="text-sm text-[--text-secondary] mb-3 line-clamp-2">
                            {resource.body}
                          </p>
                        )}
                        <div className="flex gap-2">
                          {resource.category && (
                            <span className="text-xs bg-purple-100 text-[--primary] px-2 py-1 rounded-lg">
                              {resource.category}
                            </span>
                          )}
                          {resource.file_url && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(resource.file_url, "_blank")}
                              className="rounded-xl"
                            >
                              <Upload className="w-3 h-3 mr-1" />
                              View File
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(resource)}
                      className="rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showDialog} onOpenChange={handleCloseDialog}>
          <DialogContent className="rounded-2xl bg-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-[--text-primary]">Add Resource</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Content Creation Guide, Weekly SOP"
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="e.g., Training, SOP, Guide"
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="body">Description / Content</Label>
                <Textarea
                  id="body"
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  placeholder="Add text content, instructions, or a description..."
                  className="rounded-xl resize-none"
                  rows={6}
                />
                <p className="text-xs text-[--text-secondary] mt-1">
                  You can add text content here, or upload a file below (or both)
                </p>
              </div>
              <div>
                <Label htmlFor="file">Upload File (optional)</Label>
                <div className="mt-2">
                  <input
                    id="file"
                    type="file"
                    onChange={handleFileUpload}
                    accept=".pdf,.doc,.docx,.mp4,.mov,.avi,.jpg,.jpeg,.png"
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('file').click()}
                    disabled={uploading}
                    className="w-full rounded-xl"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? "Uploading..." : formData.file_url ? "Change File" : "Upload File"}
                  </Button>
                  {formData.file_url && (
                    <p className="text-xs text-green-600 mt-2">✓ File uploaded successfully</p>
                  )}
                  <p className="text-xs text-[--text-secondary] mt-1">
                    Supported: PDF, DOC, Videos (MP4, MOV), Images
                  </p>
                </div>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={!formData.title || createResourceMutation.isPending}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                Add Resource (Visible to All Models)
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent className="bg-white rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-[--text-primary]">Delete Resource</AlertDialogTitle>
              <AlertDialogDescription className="text-[--text-secondary]">
                Are you sure you want to delete "{resourceToDelete?.title}"? This will remove it from all models' resources.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteResourceMutation.mutate(resourceToDelete.id)}
                className="bg-red-600 hover:bg-red-700 rounded-xl text-white"
              >
                Delete Resource
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}