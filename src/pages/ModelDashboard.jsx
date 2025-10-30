
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import AccountCard from "../components/model/AccountCard";
import WeeklySnapshotCard from "../components/model/WeeklySnapshotCard";
import NotesCard from "../components/model/NotesCard";
import FeedbackCard from "../components/model/FeedbackCard";
import WeeklyUpdateCard from "../components/model/WeeklyUpdateCard";
import AIAssistantCard from "../components/model/AIAssistantCard";
import ModelNotifications from "../components/model/ModelNotifications";

export default function ModelDashboard() {
  const [user, setUser] = useState(null);
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserAndModel();
  }, []);

  const loadUserAndModel = async () => {
    try {
      setLoading(true);
      const currentUser = await base44.auth.me();
      setUser(currentUser);

      let models = await base44.entities.Model.filter({ user_id: currentUser.id });
      if (models.length > 0) {
        setModel(models[0]);
      } else if (currentUser.role === 'model') {
        // If user is a model but has no model record, create one automatically
        try {
          const newModel = await base44.entities.Model.create({
            user_id: currentUser.id,
            display_name: currentUser.email.split('@')[0], // Use email prefix as default name
            bio: 'Welcome to ONLYFWB! Please update your profile.',
            is_active: true
          });
          setModel(newModel);
        } catch (createError) {
          console.error('Error creating model record:', createError);
        }
      }
    } catch (error) {
      console.error('Error loading user and model:', error);
    } finally {
      setLoading(false);
    }
  };

  const { data: metrics } = useQuery({
    queryKey: ["metrics", model?.id],
    queryFn: async () => {
      const allMetrics = await base44.entities.MetricsWeekly.filter({ model_id: model.id });
      if (allMetrics.length === 0) {
        return null;
      }
      return allMetrics.sort((a, b) => new Date(b.week_start) - new Date(a.week_start))[0];
    },
    enabled: !!model,
    initialData: null
  });

  const { data: notes } = useQuery({
    queryKey: ["notes", model?.id],
    queryFn: () => base44.entities.Note.filter({ model_id: model.id, visibility: "shared" }),
    enabled: !!model,
    initialData: []
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[--primary]" />
      </div>
    );
  }

  // Show message when no model exists for the user
  if (!model) {
    return (
      <div className="min-h-screen bg-[--background] p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <h1 className="text-3xl font-bold text-[--text-primary] mb-4">
                Welcome back!
              </h1>
              <p className="text-[--text-secondary] mb-6">
                No model profile found. Please contact your administrator to set up your profile.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">
            Welcome back, {model.display_name}
          </h1>
          <p className="text-[--text-secondary]">Here's your latest overview</p>
        </div>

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
            <NotesCard notes={notes} modelId={model.id} isAdminView={false} />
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
  );
}
