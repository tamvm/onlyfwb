
import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, ExternalLink, Calendar, ChevronDown, ChevronRight, Trash2, Upload } from "lucide-react";
import { format } from "date-fns";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminDocuments() {
  const [openModels, setOpenModels] = useState({});
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState(null);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState("");
  const [documentFile, setDocumentFile] = useState(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentKind, setDocumentKind] = useState("other");

  const queryClient = useQueryClient();

  const { data: models = [] } = useQuery({
    queryKey: ["models"],
    queryFn: () => base44.entities.Model.list("-created_date"),
  });

  const { data: documents = [] } = useQuery({
    queryKey: ["allDocuments"],
    queryFn: () => base44.entities.Document.list("-created_date"),
    staleTime: 2 * 60 * 1000, // 2 minutes
    // Removed refetchOnMount: 'always' to respect staleTime
  });

  const handleCloseDialog = () => {
    setShowUploadDialog(false);
    setSelectedModelId("");
    setDocumentFile(null);
    setDocumentTitle("");
    setDocumentKind("other");
  };

  const createDocumentMutation = useMutation({
    mutationFn: async (data) => {
      const currentUser = await base44.auth.me();
      const doc = await base44.entities.Document.create({
        model_id: data.model_id,
        kind: data.kind,
        title: data.title,
        file_url: data.file_url,
        uploaded_by_user_id: currentUser.id
      });

      // Create notification for the model
      await base44.entities.Notification.create({
        model_id: data.model_id,
        type: "document",
        title: "New Document Uploaded",
        body: `Admin uploaded: ${data.title}`,
        is_read: false
      });

      return doc;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["modelNotifications"] });
      handleCloseDialog();
    }
  });

  const updateDocumentMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Document.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      handleCloseDialog();
    }
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: (id) => base44.entities.Document.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allDocuments"] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      setShowDeleteDialog(false);
      setDocumentToDelete(null);
    }
  });

  const handleDelete = (doc) => {
    setDocumentToDelete(doc);
    setShowDeleteDialog(true);
  };

  const handleUpload = async () => {
    if (!selectedModelId || !documentFile || !documentTitle) {
      // Optionally show an error message or toast
      return;
    }

    try {
      // First, upload the file
      const { file_url } = await base44.integrations.Core.UploadFile({ file: documentFile });

      // Then, create the document using the returned file_url
      createDocumentMutation.mutate({
        model_id: selectedModelId,
        file_url: file_url,
        title: documentTitle,
        kind: documentKind
      });
    } catch (error) {
      console.error("Error uploading file or creating document:", error);
      // Optionally show an error message to the user
    }
  };

  const toggleModel = (modelId) => {
    setOpenModels(prev => ({
      ...prev,
      [modelId]: !prev[modelId]
    }));
  };

  const documentsByModel = models.map(model => ({
    model,
    documents: documents.filter(doc => doc.model_id === model.id)
  })).filter(item => item.documents.length > 0);

  return (
    <div className="min-h-screen bg-[--background] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[--text-primary] mb-2">Documents</h1>
            <p className="text-[--text-secondary]">Manage model contracts and legal documents</p>
          </div>
          <Button
            onClick={() => setShowUploadDialog(true)}
            className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Document
          </Button>
        </div>

        {documentsByModel.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-12 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-[--text-secondary]">No documents uploaded yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {documentsByModel.map(({ model, documents }) => (
              <Card key={model.id} className="rounded-2xl shadow-sm border border-[--border]">
                <Collapsible
                  open={openModels[model.id]}
                  onOpenChange={() => toggleModel(model.id)}
                >
                  <CollapsibleTrigger className="w-full">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-purple-50 rounded-2xl flex items-center justify-center">
                            <FileText className="w-5 h-5 text-[--primary]" />
                          </div>
                          <div className="text-left">
                            <h3 className="font-semibold text-[--text-primary]">
                              {model.display_name}
                            </h3>
                            <p className="text-sm text-[--text-secondary]">
                              {documents.length} document{documents.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        {openModels[model.id] ? (
                          <ChevronDown className="w-5 h-5 text-[--text-secondary]" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-[--text-secondary]" />
                        )}
                      </div>
                    </CardContent>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-6 pb-6 space-y-3 border-t border-[--border] pt-4">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex items-start gap-3 flex-1">
                            <FileText className="w-5 h-5 text-[--primary] mt-1" />
                            <div>
                              <h4 className="font-medium text-[--text-primary]">
                                {doc.title}
                              </h4>
                              <div className="flex items-center gap-2 text-sm text-[--text-secondary] mt-1">
                                <Calendar className="w-4 h-4" />
                                <span>
                                  Uploaded: {format(new Date(doc.created_date), "dd MMM yyyy")}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-xl"
                              onClick={() => window.open(doc.file_url, "_blank")}
                            >
                              <ExternalLink className="w-4 h-4 mr-2" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => handleDelete(doc)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))}
          </div>
        )}

        {/* Upload Dialog */}
        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogContent className="rounded-2xl bg-white">
            <DialogHeader>
              <DialogTitle className="text-[--text-primary]">Upload Document</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="model">Select Model *</Label>
                <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Choose a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map(model => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.display_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="title">Document Title *</Label>
                <Input
                  id="title"
                  value={documentTitle}
                  onChange={(e) => setDocumentTitle(e.target.value)}
                  placeholder="e.g., Contract, NDA, etc."
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="kind">Document Type</Label>
                <Select value={documentKind} onValueChange={setDocumentKind}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="nda">NDA</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="file">Upload File *</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setDocumentFile(e.target.files[0])}
                  className="rounded-xl"
                />
              </div>
              <Button
                onClick={handleUpload}
                disabled={!selectedModelId || !documentFile || !documentTitle || createDocumentMutation.isPending}
                className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                {createDocumentMutation.isPending ? "Uploading..." : "Upload Document"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent className="bg-white rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-[--text-primary]">Delete Document</AlertDialogTitle>
              <AlertDialogDescription className="text-[--text-secondary]">
                Are you sure you want to delete "{documentToDelete?.title}"? This action cannot be undone and will remove the document from both admin and model views.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteDocumentMutation.mutate(documentToDelete.id)}
                className="bg-red-600 hover:bg-red-700 rounded-xl"
                disabled={deleteDocumentMutation.isPending}
              >
                {deleteDocumentMutation.isPending ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
