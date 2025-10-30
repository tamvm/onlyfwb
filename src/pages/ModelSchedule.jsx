import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, X, ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ModelSchedule() {
  const navigate = useNavigate();
  const [model, setModel] = useState(null);
  const [isAdminView, setIsAdminView] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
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

  const { data: scheduleItems = [] } = useQuery({
    queryKey: ["scheduleItems", model?.id],
    queryFn: async () => {
      const allItems = await base44.entities.ScheduleItem.list();
      // Show items assigned to this model or assigned to all models (model_id is null)
      return allItems.filter(item => 
        item.model_id === model.id || item.model_id === null
      );
    },
    enabled: !!model,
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

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startDayOfWeek = monthStart.getDay();
  const emptyDays = Array(startDayOfWeek).fill(null);

  const getItemsForDate = (date) => {
    return scheduleItems.filter(item => 
      isSameDay(new Date(item.date), date)
    );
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
                  {model.display_name}'s Schedule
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
              <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Your Schedule</h1>
              <p className="text-[--text-secondary]">Tasks and reminders</p>
            </div>
          )}

          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold text-[--text-primary]">
                  {format(currentDate, "MMMM yyyy")}
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                    className="rounded-xl"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurrentDate(new Date())}
                    className="rounded-xl"
                  >
                    Today
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                    className="rounded-xl"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Day Headers */}
              <div className="grid grid-cols-7 gap-2 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="text-center font-semibold text-sm text-[--text-secondary] py-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2">
                {emptyDays.map((_, idx) => (
                  <div key={`empty-${idx}`} className="aspect-square" />
                ))}
                
                {daysInMonth.map((day) => {
                  const items = getItemsForDate(day);
                  const dayIsToday = isToday(day);
                  
                  return (
                    <div
                      key={day.toString()}
                      className={`aspect-square border rounded-xl p-2 ${
                        dayIsToday 
                          ? 'bg-purple-100 border-[--primary]' 
                          : 'bg-white border-[--border]'
                      }`}
                    >
                      <div className="text-sm font-semibold text-[--text-primary] mb-1">
                        {format(day, "d")}
                      </div>
                      <div className="space-y-1 overflow-y-auto max-h-16">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="text-xs bg-purple-100 text-[--primary] rounded px-1 py-0.5 truncate"
                            title={`${item.title} - ${item.description}`}
                          >
                            {item.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Upcoming Items */}
          <Card className="rounded-2xl shadow-sm border border-[--border] mt-6">
            <CardHeader>
              <CardTitle>Upcoming Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {scheduleItems.length === 0 ? (
                  <p className="text-[--text-secondary] text-center py-4">
                    No scheduled tasks yet
                  </p>
                ) : (
                  scheduleItems
                    .filter(item => new Date(item.date) >= new Date())
                    .sort((a, b) => new Date(a.date) - new Date(b.date))
                    .slice(0, 5)
                    .map((item) => (
                      <div key={item.id} className="p-4 bg-gray-50 rounded-xl">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-[--text-primary] mb-1">{item.title}</h4>
                            <p className="text-sm text-[--text-secondary] mb-2">{item.description}</p>
                            <p className="text-xs text-[--text-secondary]">
                              {format(new Date(item.date), "dd MMM yyyy")}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}