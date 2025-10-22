import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Pin, Calendar, Plus, Pencil, Trash2, X, Maximize2 } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function NotesCard({ notes, modelId, isAdminView = false }) {
  const [showDialog, setShowDialog] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [showExpandedView, setShowExpandedView] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    pinned: false,
    visibility: "shared"
  });

  const queryClient = useQueryClient();

  const createNoteMutation = useMutation({
    mutationFn: (data) => base44.entities.Note.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      handleCloseDialog();
    }
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Note.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      handleCloseDialog();
    }
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id) => base44.entities.Note.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    }
  });

  const handleEdit = (note) => {
    setEditingNote(note);
    setFormData({
      title: note.title,
      body: note.body,
      pinned: note.pinned,
      visibility: note.visibility
    });
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingNote(null);
    setFormData({
      title: "",
      body: "",
      pinned: false,
      visibility: "shared"
    });
  };

  const handleSubmit = async () => {
    if (editingNote) {
      updateNoteMutation.mutate({
        id: editingNote.id,
        data: formData
      });
    } else {
      const user = await base44.auth.me();
      createNoteMutation.mutate({
        model_id: modelId,
        created_by_user_id: user.id,
        ...formData
      });
    }
  };

  const sortedNotes = [...(notes || [])].sort((a, b) => {
    if (a.pinned !== b.pinned) return b.pinned - a.pinned;
    return new Date(b.created_date) - new Date(a.created_date);
  });

  return (
    <>
      <Card className="bg-white rounded-2xl shadow-sm border border-[--border] h-full flex flex-col relative">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-[--text-primary]">
              Notes from Us
            </CardTitle>
            {isAdminView && (
              <Button
                size="sm"
                onClick={() => setShowDialog(true)}
                className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col relative">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              {sortedNotes.length === 0 ? (
                <p className="text-sm text-[--text-secondary] text-center py-8">
                  No notes yet
                </p>
              ) : (
                sortedNotes.slice(0, 3).map((note) => (
                  <div
                    key={note.id}
                    className="p-3 bg-gray-50 rounded-xl border border-gray-100"
                  >
                    <div className="flex items-start justify-between mb-1">
                      <h4 className="font-medium text-sm text-[--text-primary] line-clamp-1">
                        {note.title}
                      </h4>
                      {note.pinned && (
                        <Pin className="w-3 h-3 text-[--primary] flex-shrink-0 ml-2" />
                      )}
                    </div>
                    <p className="text-sm text-[--text-secondary] line-clamp-2">{note.body}</p>
                  </div>
                ))
              )}
              {sortedNotes.length > 3 && (
                <p className="text-xs text-[--text-secondary] text-center pt-2">
                  +{sortedNotes.length - 3} more notes
                </p>
              )}
            </div>
          </ScrollArea>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setShowExpandedView(true)}
            className="absolute bottom-2 right-2 h-6 w-6 rounded-lg hover:bg-gray-100"
          >
            <Maximize2 className="w-3 h-3 text-[--text-secondary]" />
          </Button>
        </CardContent>
      </Card>

      {/* Expanded View Dialog */}
      <Dialog open={showExpandedView} onOpenChange={setShowExpandedView}>
        <DialogContent className="rounded-2xl bg-white max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-[--text-primary]">Notes from Us</DialogTitle>
              {isAdminView && (
                <Button
                  size="sm"
                  onClick={() => {
                    setShowExpandedView(false);
                    setShowDialog(true);
                  }}
                  className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Note
                </Button>
              )}
            </div>
          </DialogHeader>
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-3">
              {sortedNotes.length === 0 ? (
                <p className="text-sm text-[--text-secondary] text-center py-8">
                  No notes yet
                </p>
              ) : (
                sortedNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-4 bg-gray-50 rounded-xl border border-gray-100"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-[--text-primary] flex-1">
                        {note.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        {note.pinned && (
                          <Badge variant="secondary" className="bg-purple-100 text-[--primary]">
                            <Pin className="w-3 h-3 mr-1" />
                            Pinned
                          </Badge>
                        )}
                        {isAdminView && (
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(note)}
                              className="h-7 w-7 p-0"
                            >
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteNoteMutation.mutate(note.id)}
                              className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-[--text-secondary] mb-2 whitespace-pre-wrap">{note.body}</p>
                    <div className="flex items-center gap-1 text-xs text-[--text-secondary]">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(note.created_date), "dd MMM yyyy")}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={handleCloseDialog}>
        <DialogContent className="rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">
              {editingNote ? "Edit Note" : "Add Note"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Note title"
                className="rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                value={formData.body}
                onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                placeholder="Note content"
                className="rounded-xl resize-none"
                rows={4}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="pinned">Pin this note</Label>
              <Switch
                id="pinned"
                checked={formData.pinned}
                onCheckedChange={(checked) => setFormData({ ...formData, pinned: checked })}
              />
            </div>
            <Button
              onClick={handleSubmit}
              disabled={!formData.title || !formData.body || createNoteMutation.isPending || updateNoteMutation.isPending}
              className="w-full bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
            >
              {editingNote ? "Save Changes" : "Add Note"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}