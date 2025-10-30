import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, FileText, Video, File, ExternalLink, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ModelResources() {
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

  const { data: resources, isLoading } = useQuery({
    queryKey: ["resources"],
    queryFn: () => base44.entities.Resource.filter({ visibility: "all_models" }, "-created_at"),
    initialData: []
  });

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
                  {model.display_name}'s Resources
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
              <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Resources</h1>
              <p className="text-[--text-secondary]">Guides, SOPs, and learning materials</p>
            </div>
          )}

          {resources.length === 0 ? (
            <Card className="rounded-2xl">
              <CardContent className="py-12 text-center">
                <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-[--text-secondary]">No resources available yet. Check back soon!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {resources.map((resource) => (
                <Card key={resource.id} className="rounded-2xl shadow-sm border border-[--border] hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-[--primary]">
                        {getFileIcon(resource.file_url)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-[--text-primary]">{resource.title}</h3>
                          {resource.category && (
                            <span className="text-xs bg-purple-100 text-[--primary] px-2 py-1 rounded-lg">
                              {resource.category}
                            </span>
                          )}
                        </div>
                        {resource.body && (
                          <p className="text-sm text-[--text-secondary] mb-4 whitespace-pre-wrap">
                            {resource.body}
                          </p>
                        )}
                        {resource.file_url && (
                          <Button
                            onClick={() => window.open(resource.file_url, "_blank")}
                            className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                          >
                            <ExternalLink className="w-4 h-4 mr-2" />
                            View File
                          </Button>
                        )}
                      </div>
                    </div>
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