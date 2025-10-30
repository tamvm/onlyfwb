import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, ExternalLink, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ModelViralVideos() {
  const navigate = useNavigate();
  const [model, setModel] = useState(null);
  const [isAdminView, setIsAdminView] = useState(false);
  const [modelLoading, setModelLoading] = useState(true);

  useEffect(() => {
    loadModel();
  }, []);

  const loadModel = async () => {
    try {
      setModelLoading(true);
      const urlParams = new URLSearchParams(window.location.search);
      const modelId = urlParams.get('model_id');

      if (modelId) {
        setIsAdminView(true);
        const allModels = await base44.entities.Model.list();
        const modelData = allModels.find(m => m.id === modelId);
        if (modelData) {
          setModel(modelData);

          window.dispatchEvent(new CustomEvent('layoutPropsChange', {
            detail: {
              viewingModelDashboard: true,
              modelName: modelData.display_name,
              modelId: modelData.id
            }
          }));
        }
      } else {
        const user = await base44.auth.me();
        const models = await base44.entities.Model.filter({ user_id: user.id });
        if (models.length > 0) {
          setModel(models[0]);
        }
      }
    } catch (error) {
      console.error('Error loading model:', error);
    } finally {
      setModelLoading(false);
    }
  };

  const { data: videos, isLoading } = useQuery({
    queryKey: ["viralVideos"],
    queryFn: () => base44.entities.ViralVideo.list("-created_date"),
    initialData: []
  });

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

  const handleClose = () => {
    window.dispatchEvent(new CustomEvent('layoutPropsChange', { 
      detail: {
        viewingModelDashboard: false,
        modelName: null,
        modelId: null
      }
    }));
    navigate(createPageUrl('AdminModels'));
  };

  if (modelLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[--primary]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[--background]">
      {isAdminView && (
        <div className="sticky top-0 z-10 bg-white border-b border-[--border] px-4 md:px-8 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-[--text-primary]">
                  {model.display_name}'s Viral Videos
                </h1>
                <span className="px-3 py-1 bg-purple-100 text-[--primary] rounded-full text-sm font-medium">
                  Admin View
                </span>
              </div>
              <p className="text-sm text-[--text-secondary] mt-1">
                Viewing as administrator
              </p>
            </div>
            <Button
              onClick={handleClose}
              variant="outline"
              className="rounded-xl"
            >
              <X className="w-4 h-4 mr-2" />
              Close Dashboard
            </Button>
          </div>
        </div>
      )}

      <div className="p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          {!isAdminView && (
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Viral Videos</h1>
              <p className="text-[--text-secondary]">Trending content for inspiration</p>
            </div>
          )}

          {videos.length === 0 ? (
            <Card className="rounded-2xl">
              <CardContent className="py-12 text-center">
                <Play className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-[--text-secondary]">No viral videos yet. Check back soon for trending content!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos.map((video) => (
                <Card key={video.id} className="rounded-2xl shadow-sm border border-[--border] overflow-hidden hover:shadow-lg transition-shadow">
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
                    <Button
                      onClick={() => window.open(video.url, "_blank")}
                      className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Watch Video
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}