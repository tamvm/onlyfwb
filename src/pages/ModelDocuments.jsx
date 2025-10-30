
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, ExternalLink, Calendar, X } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ModelDocuments() {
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

  const { data: documents } = useQuery({
    queryKey: ["documents", model?.id],
    queryFn: () => base44.entities.Document.filter({ model_id: model.id }),
    enabled: !!model,
    initialData: [],
    staleTime: 0, // Always fetch fresh data
    refetchInterval: 5000, // Refetch every 5 seconds when component is mounted
  });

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

  if (modelLoading) {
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
                  {model.display_name}'s Documents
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
              <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Documents</h1>
              <p className="text-[--text-secondary]">Your legal documents and contracts</p>
            </div>
          )}

          <div className="grid gap-4">
            {documents.length === 0 ? (
              <Card className="rounded-2xl">
                <CardContent className="py-12 text-center">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-[--text-secondary]">No documents yet</p>
                </CardContent>
              </Card>
            ) : (
              documents.map((doc) => (
                <Card key={doc.id} className="rounded-2xl shadow-sm border border-[--border]">
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                          <FileText className="w-6 h-6 text-[--primary]" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[--text-primary] mb-2">
                            {doc.title}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-[--text-secondary]">
                            <Calendar className="w-4 h-4" />
                            <span>
                              Uploaded: {format(new Date(doc.created_date), "dd MMM yyyy")}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => window.open(doc.file_url, "_blank")}
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        View Document
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
