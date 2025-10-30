import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingUp, DollarSign, Clock, X } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ModelAnalytics() {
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

  const { data: metrics } = useQuery({
    queryKey: ["myMetrics", model?.id],
    queryFn: () => base44.entities.MetricsWeekly.filter({ model_id: model.id }, "-week_start", 12),
    enabled: !!model,
    initialData: []
  });

  const chartData = metrics.map(m => ({
    week: format(new Date(m.week_start), "MMM dd"),
    earnings: m.earnings_cents / 100,
    subs: m.subs_delta,
    ctr: (m.ppv_ctr * 100).toFixed(1),
    replyTime: Math.round(m.reply_time_sec / 60)
  })).reverse();

  const totalEarnings = metrics.reduce((sum, m) => sum + m.earnings_cents, 0) / 100;
  const totalSubsChange = metrics.reduce((sum, m) => sum + m.subs_delta, 0);
  const avgCTR = metrics.length > 0 
    ? (metrics.reduce((sum, m) => sum + m.ppv_ctr, 0) / metrics.length * 100).toFixed(1)
    : 0;
  const avgReplyTime = metrics.length > 0
    ? Math.round(metrics.reduce((sum, m) => sum + m.reply_time_sec, 0) / metrics.length / 60)
    : 0;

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
                  {model.display_name}'s Analytics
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
        <div className="max-w-7xl mx-auto">
          {!isAdminView && (
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Analytics</h1>
              <p className="text-[--text-secondary]">Deep-dive into your performance</p>
            </div>
          )}

          {metrics.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card className="rounded-2xl shadow-sm border border-[--border]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-[--text-secondary]">
                      Total Earnings
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center">
                        <DollarSign className="w-6 h-6 text-green-600" />
                      </div>
                      <p className="text-3xl font-bold text-[--text-primary]">
                        ${totalEarnings.toFixed(0)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm border border-[--border]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-[--text-secondary]">
                      Subs Change
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-blue-600" />
                      </div>
                      <p className="text-3xl font-bold text-[--text-primary]">
                        {totalSubsChange > 0 ? '+' : ''}{totalSubsChange}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm border border-[--border]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-[--text-secondary]">
                      Avg PPV CTR
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                        <BarChart3 className="w-6 h-6 text-[--primary]" />
                      </div>
                      <p className="text-3xl font-bold text-[--text-primary]">
                        {avgCTR}%
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm border border-[--border]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-[--text-secondary]">
                      Avg Reply Time
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center">
                        <Clock className="w-6 h-6 text-orange-600" />
                      </div>
                      <p className="text-3xl font-bold text-[--text-primary]">
                        {avgReplyTime}m
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="rounded-2xl shadow-sm border border-[--border] mb-6">
                <CardHeader>
                  <CardTitle>Earnings Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="earnings" stroke="#7C3AED" strokeWidth={2} name="Earnings ($)" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="rounded-2xl shadow-sm border border-[--border]">
                  <CardHeader>
                    <CardTitle>Subscriber Growth</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="week" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="subs" fill="#7C3AED" name="Subs Δ" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm border border-[--border]">
                  <CardHeader>
                    <CardTitle>PPV Click-Through Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="week" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="ctr" stroke="#10B981" strokeWidth={2} name="CTR (%)" />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <Card className="rounded-2xl">
              <CardContent className="py-12 text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-[--text-secondary]">No analytics data available yet</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}