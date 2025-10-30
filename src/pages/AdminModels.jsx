
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Plus, Mail, Calendar, Users, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";
import { createPageUrl } from "@/utils";
import { useNavigate } from "react-router-dom";
import { useAgency } from "@/components/AgencyContext";

export default function AdminModels() {
  const navigate = useNavigate();
  const { agency } = useAgency();
  const [showDialog, setShowDialog] = useState(false);
  const [editingModel, setEditingModel] = useState(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [modelToDelete, setModelToDelete] = useState(null);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectingModel, setConnectingModel] = useState(null);
  const [contractFile, setContractFile] = useState(null);
  const [formData, setFormData] = useState({
    email: "",
    display_name: "",
    signed_at: "",
    status: "active",
    of_account_handle: "",
    of_api_key: "",
    of_api_secret: "",
    ai_assistant_enabled: true
  });

  const queryClient = useQueryClient();

  const { data: models, isLoading } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list("-created_date"),
    initialData: [],
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: () => base44.entities.User.list(),
    initialData: []
  });

  const { data: connections = [] } = useQuery({
    queryKey: ["externalConnections"],
    queryFn: () => base44.entities.ExternalConnection.list(),
    initialData: []
  });

  const createModelMutation = useMutation({
    mutationFn: async (data) => {
      // Create user account first
      const newUser = await base44.entities.User.create({
        email: data.email,
        full_name: data.display_name,
        role: "user"
      });
      
      // Create agency membership for the model if agency exists
      if (agency) {
        await base44.entities.AgencyMembership.create({
          agency_id: agency.id,
          user_id: newUser.id,
          role: "model"
        });
      }
      
      // Create model profile linked to user
      const modelData = {
        user_id: newUser.id,
        display_name: data.display_name,
        signed_at: data.signed_at || new Date().toISOString().split('T')[0],
        status: data.status,
        of_account_handle: data.of_account_handle,
        of_api_key: data.of_api_key,
        of_api_secret: data.of_api_secret,
        ai_assistant_enabled: data.ai_assistant_enabled,
        connection_status: "not_connected"
      };
      
      if (agency) {
        modelData.agency_id = agency.id;
      }
      
      const model = await base44.entities.Model.create(modelData);

      // Upload contract if provided
      if (data.contractFile) {
        try {
          const { file_url } = await base44.integrations.Core.UploadFile({ file: data.contractFile });
          const currentUser = await base44.auth.me();
          const docData = {
            model_id: model.id,
            category: "contract",
            title: "Contract Document",
            file_url: file_url,
            uploaded_by_user_id: currentUser.id
          };
          
          if (agency) {
            docData.agency_id = agency.id;
          }
          
          await base44.entities.Document.create(docData);
        } catch (error) {
          console.error("Error uploading contract:", error);
        }
      }

      // Send welcome email with login details
      const agencyName = agency?.name || "ONLYFWB";
      await base44.integrations.Core.SendEmail({
        to: data.email,
        subject: `Welcome to ${agencyName} Model Portal`,
        body: `Hi ${data.display_name},

Your ${agencyName} Model Portal account has been created!

Email: ${data.email}
Portal URL: ${window.location.origin}

Please use the "Forgot Password" link on the login page to set your password.

Best regards,
${agencyName} Team`
      });

      return model;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["allDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["users"] }); // Invalidate users as new user is created
      handleCloseDialog();
    }
  });

  const updateModelMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // Update model
      await base44.entities.Model.update(id, {
        display_name: data.display_name,
        signed_at: data.signed_at,
        status: data.status,
        of_account_handle: data.of_account_handle,
        of_api_key: data.of_api_key,
        of_api_secret: data.of_api_secret,
        ai_assistant_enabled: data.ai_assistant_enabled
      });
      
      // Update user email and full_name if they changed
      const model = models.find(m => m.id === id);
      if (model && model.user_id && data.email) {
        const user = users.find(u => u.id === model.user_id);
        if (user && user.email !== data.email) {
          await base44.entities.User.update(model.user_id, {
            email: data.email,
            full_name: data.display_name
          });
        } else if (user && user.full_name !== data.display_name) {
          // If only display_name changed, update full_name
          await base44.entities.User.update(model.user_id, {
            full_name: data.display_name
          });
        }
      }
      
      // Upload new contract if provided
      if (data.contractFile) {
        try {
          const { file_url } = await base44.integrations.Core.UploadFile({ file: data.contractFile });
          const currentUser = await base44.auth.me();

          // Check if contract already exists
          const existingDocs = await base44.entities.Document.filter({
            model_id: id,
            category: "contract"
          });
          
          if (existingDocs.length > 0) {
            // Update existing contract
            const updateData = {
              file_url: file_url,
              title: "Contract Document",
              uploaded_by_user_id: currentUser.id
            };
            
            if (agency) {
              updateData.agency_id = agency.id;
            }
            
            await base44.entities.Document.update(existingDocs[0].id, updateData);
          } else {
            // Create new contract document
            const docData = {
              model_id: id,
              category: "contract",
              title: "Contract Document",
              file_url: file_url,
              uploaded_by_user_id: currentUser.id
            };
            
            if (agency) {
              docData.agency_id = agency.id;
            }
            
            await base44.entities.Document.create(docData);
          }
        } catch (error) {
          console.error("Error uploading contract:", error);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["allDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      handleCloseDialog();
    }
  });

  const deleteModelMutation = useMutation({
    mutationFn: async (model) => {
      // Delete model record
      await base44.entities.Model.delete(model.id);
      // Mark user as inactive
      if (model.user_id) {
        try {
          await base44.entities.User.update(model.user_id, { is_active: false });
          if (agency) {
            const membership = await base44.entities.AgencyMembership.filter({ user_id: model.user_id, agency_id: agency.id });
            if (membership.length > 0) {
              await base44.entities.AgencyMembership.delete(membership[0].id);
            }
          }
        } catch (error) {
          console.error("Error deactivating user or deleting membership:", error);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["users"] }); // Invalidate users as one is deactivated
      setShowDeleteDialog(false);
      setModelToDelete(null);
    }
  });

  const handleOpenConnect = (model) => {
    setConnectingModel(model);
    setShowConnectModal(true);
  };

  const handleSimulateConnect = async () => {
    if (!connectingModel) {
      console.error("Cannot simulate connection: Model data missing.");
      return;
    }
    
    try {
      // Update model status
      await base44.entities.Model.update(connectingModel.id, {
        connection_status: "connected"
      });
      
      // Update or create external connection
      const existingConnections = connections.filter(c => c.model_id === connectingModel.id && c.provider === "mock");
      
      const connectionData = {
        model_id: connectingModel.id,
        provider: "mock",
        handle: connectingModel.of_account_handle || "demo",
        status: "connected",
        connected_at: new Date().toISOString()
      };
      
      if (existingConnections.length > 0) {
        await base44.entities.ExternalConnection.update(existingConnections[0].id, connectionData);
      } else {
        await base44.entities.ExternalConnection.create(connectionData);
      }
      
      // Create dummy metrics
      const metricsData = {
        model_id: connectingModel.id,
        week_start: new Date().toISOString().split('T')[0],
        subs_delta: 17,
        earnings_cents: 198000,
        ppv_ctr: 0.42,
        reply_time_sec: 180
      };
      
      if (agency) {
        metricsData.agency_id = agency.id;
      }
      
      await base44.entities.MetricsWeekly.create(metricsData);
      
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["externalConnections"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      setShowConnectModal(false);
      setConnectingModel(null);
    } catch (error) {
      console.error("Error simulating connection:", error);
    }
  };

  const getUserEmail = (userId) => {
    const user = users.find(u => u.id === userId);
    return user?.email || "No email";
  };

  const getConnectionStatusBadge = (model) => {
    const status = model.connection_status || "not_connected";
    const colors = {
      connected: "bg-green-100 text-green-800 border-green-200",
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
      not_connected: "bg-gray-100 text-gray-800 border-gray-200",
      error: "bg-red-100 text-red-800 border-red-200"
    };
    
    const labels = {
      connected: "Connected",
      pending: "Pending Link",
      not_connected: "Not Connected",
      error: "Error"
    };
    
    return (
      <Badge className={`${colors[status]} border`}>
        {labels[status]}
      </Badge>
    );
  };

  const handleEdit = (model) => {
    setEditingModel(model);
    setContractFile(null);
    setFormData({
      email: getUserEmail(model.user_id),
      display_name: model.display_name || "",
      signed_at: model.signed_at || "",
      status: model.status || "active",
      of_account_handle: model.of_account_handle || "",
      of_api_key: model.of_api_key || "",
      of_api_secret: model.of_api_secret || "",
      ai_assistant_enabled: model.ai_assistant_enabled ?? true
    });
    setShowDialog(true);
  };

  const handleDelete = (model) => {
    setModelToDelete(model);
    setShowDeleteDialog(true);
  };

  const handleViewDashboard = (model) => {
    navigate(createPageUrl(`ModelDashboardView?model_id=${model.id}`));
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingModel(null);
    setContractFile(null);
    setFormData({
      email: "",
      display_name: "",
      signed_at: "",
      status: "active",
      of_account_handle: "",
      of_api_key: "",
      of_api_secret: "",
      ai_assistant_enabled: true
    });
  };

  const handleSubmit = () => {
    const dataToSubmit = { ...formData, contractFile };
    if (editingModel) {
      updateModelMutation.mutate({
        id: editingModel.id,
        data: {
          email: dataToSubmit.email, // Added for email editing and syncing
          display_name: dataToSubmit.display_name,
          signed_at: dataToSubmit.signed_at,
          status: dataToSubmit.status,
          of_account_handle: dataToSubmit.of_account_handle,
          of_api_key: dataToSubmit.of_api_key,
          of_api_secret: dataToSubmit.of_api_secret,
          ai_assistant_enabled: dataToSubmit.ai_assistant_enabled,
          contractFile: dataToSubmit.contractFile
        }
      });
    } else {
      createModelMutation.mutate(dataToSubmit);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200";
      case "paused":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "ended":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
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
            <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Models</h1>
            <p className="text-[--text-secondary]">Manage model accounts and settings</p>
          </div>
          <Button
            onClick={() => setShowDialog(true)}
            className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Model
          </Button>
        </div>

        {models.length === 0 ? (
          <Card className="rounded-2xl shadow-sm border border-[--border]">
            <CardContent className="py-16 text-center">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold text-[--text-primary] mb-2">No models yet</h3>
              <p className="text-[--text-secondary] mb-4">
                Get started by adding your first model to the portal
              </p>
              <Button
                onClick={() => setShowDialog(true)}
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Model
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {models.map((model) => (
              <Card 
                key={model.id} 
                className="rounded-2xl shadow-sm border border-[--border] hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => handleViewDashboard(model)}
              >
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center">
                        <Users className="w-6 h-6 text-[--primary]" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1 flex-wrap">
                          <h3 className="font-semibold text-[--text-primary]">
                            {model.display_name}
                          </h3>
                          <Badge className={`${getStatusColor(model.status)} border`}>
                            {model.status.toUpperCase()}
                          </Badge>
                          {getConnectionStatusBadge(model)}
                        </div>
                        <p className="text-xs text-[--text-secondary] mb-2 font-mono">
                          ID: {model.id}
                        </p>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm text-[--text-secondary]">
                            <Mail className="w-4 h-4" />
                            <span>{getUserEmail(model.user_id)}</span>
                          </div>
                          {model.signed_at && (
                            <div className="flex items-center gap-2 text-sm text-[--text-secondary]">
                              <Calendar className="w-4 h-4" />
                              <span>Signed: {format(new Date(model.signed_at), "dd MMM yyyy")}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
                      {model.connection_status === "pending" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenConnect(model)}
                          className="rounded-xl bg-yellow-50 border-yellow-200 text-yellow-800 hover:bg-yellow-100"
                        >
                          Open
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(model)}
                        className="rounded-xl"
                      >
                        <Pencil className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(model)}
                        className="rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add/Edit Model Dialog */}
        <Dialog open={showDialog} onOpenChange={handleCloseDialog}>
          <DialogContent className="rounded-2xl max-h-[90vh] overflow-y-auto bg-white">
            <DialogHeader>
              <DialogTitle className="text-[--text-primary]">
                {editingModel ? "Edit Model" : "Add New Model"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-[--text-primary]">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="rounded-xl bg-white text-[--text-primary]"
                  placeholder="model@example.com"
                />
                {editingModel ? (
                  <p className="text-xs text-[--text-secondary] mt-1">
                    Updating email will change the login credentials for this model.
                  </p>
                ) : (
                  <p className="text-xs text-[--text-secondary] mt-1">
                    They'll receive login instructions via email.
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="display_name" className="text-[--text-primary]">Display Name *</Label>
                <Input
                  id="display_name"
                  value={formData.display_name}
                  onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                  className="rounded-xl bg-white text-[--text-primary]"
                  placeholder="Jane Doe"
                />
              </div>
              <div>
                <Label htmlFor="signed_at" className="text-[--text-primary]">Date Signed</Label>
                <Input
                  id="signed_at"
                  type="date"
                  value={formData.signed_at}
                  onChange={(e) => setFormData({ ...formData, signed_at: e.target.value })}
                  className="rounded-xl bg-white text-[--text-primary]"
                />
              </div>
              <div>
                <Label htmlFor="contract" className="text-[--text-primary]">Contract Document</Label>
                <Input
                  id="contract"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setContractFile(e.target.files[0])}
                  className="rounded-xl bg-white text-[--text-primary]"
                />
                <p className="text-xs text-[--text-secondary] mt-1">
                  Upload the model's contract (PDF or Word document)
                </p>
              </div>
              <div>
                <Label htmlFor="of_account_handle" className="text-[--text-primary]">OnlyFans Handle</Label>
                <Input
                  id="of_account_handle"
                  value={formData.of_account_handle}
                  onChange={(e) => setFormData({ ...formData, of_account_handle: e.target.value })}
                  className="rounded-xl bg-white text-[--text-primary]"
                  placeholder="@username"
                />
              </div>
              <div>
                <Label htmlFor="status" className="text-[--text-primary]">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger className="rounded-xl bg-white text-[--text-primary]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                    <SelectItem value="ended">Ended</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-medium text-sm mb-3 text-[--text-primary]">
                  OnlyFans API Credentials (Optional)
                </h3>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="of_api_key" className="text-[--text-primary]">API Key</Label>
                    <Input
                      id="of_api_key"
                      type="password"
                      value={formData.of_api_key}
                      onChange={(e) => setFormData({ ...formData, of_api_key: e.target.value })}
                      className="rounded-xl bg-white text-[--text-primary]"
                      placeholder="Enter API key"
                    />
                  </div>
                  <div>
                    <Label htmlFor="of_api_secret" className="text-[--text-primary]">API Secret</Label>
                    <Input
                      id="of_api_secret"
                      type="password"
                      value={formData.of_api_secret}
                      onChange={(e) => setFormData({ ...formData, of_api_secret: e.target.value })}
                      className="rounded-xl bg-white text-[--text-primary]"
                      placeholder="Enter API secret"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t pt-4">
                <div className="space-y-0.5">
                  <Label htmlFor="ai_assistant" className="text-[--text-primary]">AI Assistant</Label>
                  <p className="text-xs text-[--text-secondary]">
                    Enable AI-powered content assistance
                  </p>
                </div>
                <Switch
                  id="ai_assistant"
                  checked={formData.ai_assistant_enabled}
                  onCheckedChange={(checked) => 
                    setFormData({ ...formData, ai_assistant_enabled: checked })
                  }
                />
              </div>

              <Button
                onClick={handleSubmit}
                disabled={
                  (createModelMutation.isPending || updateModelMutation.isPending) || 
                  !formData.display_name ||
                  !formData.email // Email is now always required
                }
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl text-white"
              >
                {editingModel ? "Save Changes" : "Add Model"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent className="bg-white rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-[--text-primary]">Remove Model</AlertDialogTitle>
              <AlertDialogDescription className="text-[--text-secondary]">
                Are you sure you want to remove {modelToDelete?.display_name}? This will deactivate their account. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteModelMutation.mutate(modelToDelete)}
                className="bg-red-600 hover:bg-red-700 rounded-xl text-white"
              >
                Remove Model
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Connect Modal */}
        <Dialog open={showConnectModal} onOpenChange={setShowConnectModal}>
          <DialogContent className="rounded-2xl bg-white">
            <DialogHeader>
              <DialogTitle className="text-[--text-primary]">
                Connect OnlyFans for {connectingModel?.display_name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                <p className="text-sm text-purple-900 mb-2">
                  <strong>Mock Mode:</strong> Simulating connection for testing
                </p>
                <p className="text-xs text-purple-800">
                  Handle: @{connectingModel?.of_account_handle || "demo"}
                </p>
              </div>
              
              <Button
                onClick={handleSimulateConnect}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                Simulate Connect
              </Button>
              
              <p className="text-xs text-[--text-secondary] text-center">
                This will create a dummy connection and seed sample metrics data
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
