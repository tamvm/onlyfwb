
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import AccountCard from "../components/model/AccountCard";
import WeeklySnapshotCard from "../components/model/WeeklySnapshotCard";
import NotesCard from "../components/model/NotesCard";
import FeedbackCard from "../components/model/FeedbackCard";
import WeeklyUpdateCard from "../components/model/WeeklyUpdateCard";
import AIAssistantCard from "../components/model/AIAssistantCard";
import ModelNotifications from "../components/model/ModelNotifications";

export default function ModelDashboardView() {
  const navigate = useNavigate();
  const [model, setModel] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadModel();
  }, []);

  const loadModel = async () => {
    try {
      setLoading(true);
      const urlParams = new URLSearchParams(window.location.search);
      const modelId = urlParams.get('model_id');

      if (!modelId) {
        navigate(createPageUrl('AdminModels'));
        return;
      }

      const allModels = await base44.entities.Model.list();
      const modelData = allModels.find(m => m.id === modelId);

      if (!modelData) {
        navigate(createPageUrl('AdminModels'));
        return;
      }

      setModel(modelData);
      setUser({ email: "admin@onlyfwb.com", role: "admin" });

      window.dispatchEvent(new CustomEvent('layoutPropsChange', {
        detail: {
          viewingModelDashboard: true,
          modelName: modelData.display_name,
          modelId: modelData.id
        }
      }));
    } catch (error) {
      console.error('Error loading model:', error);
    } finally {
      setLoading(false);
    }
  };

  const { data: metrics } = useQuery({
    queryKey: ["metrics", model?.id],
    queryFn: async () => {
      const allMetrics = await base44.entities.MetricsWeekly.filter({ model_id: model.id });
      return allMetrics.sort((a, b) => new Date(b.week_start) - new Date(a.week_start))[0];
    },
    enabled: !!model,
    initialData: null
  });

  const { data: notes } = useQuery({
    queryKey: ["notes", model?.id],
    queryFn: () => base44.entities.Note.filter({ model_id: model.id }),
    enabled: !!model,
    initialData: []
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[--primary]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[--background]">
      {/* Admin Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-[--border] px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-[--text-primary]">
                {model.display_name}'s Dashboard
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

      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="space-y-6">
            {/* Top Row - Account on left, Snapshot + Update stacked on right */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Your Account - full height, full width */}
              <div className="w-full">
                <AccountCard model={model} user={user} />
              </div>
              
              {/* Weekly Snapshot + Weekly Update stacked - equal heights */}
              <div className="grid grid-rows-2 gap-6">
                <WeeklySnapshotCard metrics={metrics} />
                <WeeklyUpdateCard modelId={model.id} />
              </div>
            </div>

            {/* Bottom Section - Everything else */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <NotesCard notes={notes} modelId={model.id} isAdminView={true} />
              <FeedbackCard modelId={model.id} />
              <ModelNotifications modelId={model.id} />
            </div>

            {/* AI Assistant */}
            {model.ai_assistant_enabled && (
              <div>
                <AIAssistantCard metrics={metrics} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
