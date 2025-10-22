import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Play, Plus, Trash2, ExternalLink } from "lucide-react";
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

export default function AdminViralVideos() {
  const [showDialog, setShowDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [videoToDelete, setVideoToDelete] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    platform: "instagram",
    url: "",
    thumbnail_url: ""
  });

  const queryClient = useQueryClient();

  const { data: videos, isLoading } = useQuery({
    queryKey: ["viralVideos"],
    queryFn: () => base44.entities.ViralVideo.list("-created_date"),
    initialData: []
  });

  const createVideoMutation = useMutation({
    mutationFn: async (data) => {
      return await base44.entities.ViralVideo.create({
        ...data,
        is_featured: false,
        audience: "all",
        tags: []
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["viralVideos"] });
      handleCloseDialog();
    }
  });

  const deleteVideoMutation = useMutation({
    mutationFn: (id) => base44.entities.ViralVideo.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["viralVideos"] });
      setShowDeleteDialog(false);
      setVideoToDelete(null);
    }
  });

  const handleDelete = (video) => {
    setVideoToDelete(video);
    setShowDeleteDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setFormData({
      title: "",
      platform: "instagram",
      url: "",
      thumbnail_url: ""
    });
  };

  const handleSubmit = () => {
    createVideoMutation.mutate(formData);
  };

  const getPlatformColor = (platform) => {
    switch (platform) {
      case "instagram":
        return "bg-pink-100 text-pink-800";
      case "tiktok":
        return "bg-black text-white";
      case "youtube":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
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
            <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Viral Videos</h1>
            <p className="text-[--text-secondary]">Share trending content with all models</p>
          </div>
          <Button
            onClick={() => setShowDialog(true)}
            className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Viral Video
          </Button>
        </div>

        {videos.length === 0 ? (
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardContent className="py-16 text-center">
              <Play className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold text-[--text-primary] mb-2">No viral videos yet</h3>
              <p className="text-[--text-secondary] mb-4">
                Share trending videos from Instagram, TikTok, or YouTube with all your models
              </p>
              <Button
                onClick={() => setShowDialog(true)}
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Video
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((video) => (
              <Card key={video.id} className="rounded-2xl shadow-sm border border-[--border] overflow-hidden">
                <div className="aspect-video bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center relative">
                  {video.thumbnail_url ? (
                    <img 
                      src={video.thumbnail_url} 
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Play className="w-16 h-16 text-[--primary] opacity-50" />
                  )}
                  <Badge className={`absolute top-3 right-3 ${getPlatformColor(video.platform)}`}>
                    {video.platform}
                  </Badge>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-[--text-primary] mb-3">{video.title}</h3>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(video.url, "_blank")}
                      className="flex-1 rounded-xl"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(video)}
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
          <DialogContent className="rounded-2xl bg-white">
            <DialogHeader>
              <DialogTitle className="text-[--text-primary]">Add Viral Video</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Video Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Top performing hook this week"
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="platform">Platform *</Label>
                <select
                  id="platform"
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2"
                >
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="youtube">YouTube</option>
                </select>
              </div>
              <div>
                <Label htmlFor="url">Video URL *</Label>
                <Input
                  id="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://instagram.com/reel/..."
                  className="rounded-xl"
                />
                <p className="text-xs text-[--text-secondary] mt-1">
                  Paste the full URL from Instagram, TikTok, or YouTube
                </p>
              </div>
              <div>
                <Label htmlFor="thumbnail_url">Thumbnail URL (optional)</Label>
                <Input
                  id="thumbnail_url"
                  value={formData.thumbnail_url}
                  onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                  placeholder="https://..."
                  className="rounded-xl"
                />
                <p className="text-xs text-[--text-secondary] mt-1">
                  Optional: Add a custom thumbnail image URL
                </p>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={!formData.title || !formData.url || createVideoMutation.isPending}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                Add Video (Visible to All Models)
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent className="bg-white rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-[--text-primary]">Delete Video</AlertDialogTitle>
              <AlertDialogDescription className="text-[--text-secondary]">
                Are you sure you want to delete "{videoToDelete?.title}"? This will remove it from all models' dashboards.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteVideoMutation.mutate(videoToDelete.id)}
                className="bg-red-600 hover:bg-red-700 rounded-xl text-white"
              >
                Delete Video
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}