import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar, Plus, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from "date-fns";

export default function AdminSchedules() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showDialog, setShowDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: ""
  });

  const queryClient = useQueryClient();

  const { data: models = [] } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list(),
  });

  const { data: scheduleItems = [] } = useQuery({
    queryKey: ["scheduleItems"],
    queryFn: () => base44.entities.ScheduleItem.list(),
  });

  const createScheduleItemMutation = useMutation({
    mutationFn: async (data) => {
      const currentUser = await base44.auth.me();
      
      // Parse @mentions to find specific models
      const mentionRegex = /@(\w+\s*\w*)/g;
      const mentions = [...data.description.matchAll(mentionRegex)];
      
      if (mentions.length > 0) {
        // Create for each mentioned model
        for (const mention of mentions) {
          const mentionedName = mention[1].trim();
          const model = models.find(m => 
            m.display_name.toLowerCase().includes(mentionedName.toLowerCase())
          );
          
          if (model) {
            await base44.entities.ScheduleItem.create({
              scheduled_date: format(data.date, "yyyy-MM-dd"),
              title: data.title,
              description: data.description,
              model_id: model.id,
              created_by: currentUser.id
            });
            
            // Notify the model
            await base44.entities.Notification.create({
              model_id: model.id,
              type: "admin_response",
              title: "New Schedule Item",
              body: `${data.title} - ${format(data.date, "dd MMM yyyy")}`,
              is_read: false
            });
          }
        }
      } else {
        // Create one schedule item for all models
        await base44.entities.ScheduleItem.create({
          scheduled_date: format(data.date, "yyyy-MM-dd"),
          title: data.title,
          description: data.description,
          model_id: null, // null means for all
          created_by: currentUser.id
        });

        // Notify all models
        for (const model of models) {
          await base44.entities.Notification.create({
            model_id: model.id,
            type: "admin_response",
            title: "New Schedule Item",
            body: `${data.title} - ${format(data.date, "dd MMM yyyy")}`,
            is_read: false
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduleItems"] });
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
      setShowDialog(false);
      setFormData({ title: "", description: "" });
      setSelectedDate(null);
    }
  });

  const deleteScheduleItemMutation = useMutation({
    mutationFn: (id) => base44.entities.ScheduleItem.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scheduleItems"] });
    }
  });

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const startDayOfWeek = monthStart.getDay();
  const emptyDays = Array(startDayOfWeek).fill(null);

  const handleAddItem = (date) => {
    setSelectedDate(date);
    setShowDialog(true);
  };

  const handleSubmit = () => {
    if (!selectedDate || !formData.title) return;
    createScheduleItemMutation.mutate({
      date: selectedDate,
      ...formData
    });
  };

  const getItemsForDate = (date) => {
    return scheduleItems.filter(item =>
      isSameDay(new Date(item.scheduled_date), date)
    );
  };

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Schedule</h1>
          <p className="text-[--text-secondary]">Manage tasks and reminders for models</p>
        </div>

        {/* Calendar Navigation */}
        <Card className="rounded-2xl shadow-sm border border-[--border] mb-6">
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
                    className={`aspect-square border rounded-xl p-2 cursor-pointer transition-all hover:shadow-md ${
                      dayIsToday 
                        ? 'bg-purple-100 border-[--primary]' 
                        : 'bg-white border-[--border]'
                    }`}
                    onClick={() => handleAddItem(day)}
                  >
                    <div className="text-sm font-semibold text-[--text-primary] mb-1">
                      {format(day, "d")}
                    </div>
                    <div className="space-y-1 overflow-y-auto max-h-16">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="text-xs bg-purple-100 text-[--primary] rounded px-1 py-0.5 truncate"
                          onClick={(e) => e.stopPropagation()}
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

        {/* Schedule Items List */}
        <Card className="rounded-2xl shadow-sm border border-[--border]">
          <CardHeader>
            <CardTitle>All Schedule Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {scheduleItems.length === 0 ? (
                <p className="text-[--text-secondary] text-center py-4">
                  No schedule items yet. Click a date to add one.
                </p>
              ) : (
                scheduleItems.map((item) => {
                  const model = models.find(m => m.id === item.model_id);
                  return (
                    <div key={item.id} className="flex items-start justify-between p-4 bg-gray-50 rounded-xl">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-[--text-primary]">{item.title}</h4>
                          {model && (
                            <span className="text-xs bg-purple-100 text-[--primary] px-2 py-1 rounded-full">
                              @{model.display_name}
                            </span>
                          )}
                          {!model && (
                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                              All Models
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[--text-secondary] mb-2">{item.description}</p>
                        <p className="text-xs text-[--text-secondary]">
                          {format(new Date(item.scheduled_date), "dd MMM yyyy")}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteScheduleItemMutation.mutate(item.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Add Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="rounded-2xl bg-white">
            <DialogHeader>
              <DialogTitle>Add Schedule Item</DialogTitle>
              {selectedDate && (
                <p className="text-sm text-[--text-secondary]">
                  {format(selectedDate, "dd MMMM yyyy")}
                </p>
              )}
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Content deadline"
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Use @ModelName to assign to specific model, or leave blank for all models"
                  className="rounded-xl"
                  rows={4}
                />
                <p className="text-xs text-[--text-secondary] mt-1">
                  Tip: Type @Sophia Rose to assign only to that model
                </p>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={!formData.title || createScheduleItemMutation.isPending}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                Add to Schedule
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}