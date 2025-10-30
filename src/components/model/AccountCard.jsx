
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Shield, Calendar, Pencil, Save, X, Maximize2 } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function AccountCard({ model, user }) {
  const [showAccessDialog, setShowAccessDialog] = useState(false);
  const [showAboutDialog, setShowAboutDialog] = useState(false);
  const [contract, setContract] = useState(null);
  const [isEditingAbout, setIsEditingAbout] = useState(false);
  const [profileData, setProfileData] = useState({
    age: "",
    dob: "",
    origin: "",
    current_location: "",
    height: "",
    bra_size: "",
    content_dos_donts: "",
    personality: "",
    portrayal: "",
    hobbies: "",
    likes: "",
    dislikes: "",
    price_tit_pics: "",
    price_ass_pics: "",
    price_pussy_pics: "",
    price_solo_videos: "",
    price_teasers: "",
    price_bg_content: "",
    price_bb_content: "",
    price_gg_content: "",
    price_5min_videos: "",
    price_10min_videos: "",
    price_15min_videos: ""
  });
  const queryClient = useQueryClient();

  useEffect(() => {
    loadContract();
    loadProfileData();
  }, [model]);

  const loadContract = async () => {
    try {
      const docs = await base44.entities.Document.filter({
        model_id: model.id,
        category: "contract"
      });
      if (docs.length > 0) {
        setContract(docs[0]);
      }
    } catch (error) {
      console.error("Error loading contract:", error);
    }
  };

  const loadProfileData = () => {
    if (model?.about_me) {
      try {
        const parsed = JSON.parse(model.about_me);
        setProfileData(parsed);
      } catch (error) {
        setProfileData({
          age: "",
          dob: "",
          origin: "",
          current_location: "",
          height: "",
          bra_size: "",
          content_dos_donts: "",
          personality: "",
          portrayal: "",
          hobbies: "",
          likes: "",
          dislikes: "",
          price_tit_pics: "",
          price_ass_pics: "",
          price_pussy_pics: "",
          price_solo_videos: "",
          price_teasers: "",
          price_bg_content: "",
          price_bb_content: "",
          price_gg_content: "",
          price_5min_videos: "",
          price_10min_videos: "",
          price_15min_videos: ""
        });
      }
    }
  };

  const updateAboutMutation = useMutation({
    mutationFn: async (data) => {
      await base44.entities.Model.update(model.id, data);
      
      const notificationData = {
        model_id: model.id,
        type: "admin_alert",
        title: "Profile Updated",
        body: `${model.display_name} updated their profile information`,
        is_read: false
      };
      
      if (model.agency_id) {
        notificationData.agency_id = model.agency_id;
      }
      
      await base44.entities.Notification.create(notificationData);
      
      // Return the updated model data
      const updatedModels = await base44.entities.Model.filter({ id: model.id });
      return updatedModels[0];
    },
    onSuccess: (updatedModel) => {
      queryClient.invalidateQueries({ queryKey: ["models"] });
      queryClient.invalidateQueries({ queryKey: ["adminNotifications"] });
      
      // Update parent component by triggering a re-fetch
      if (updatedModel) {
        // Force a reload of the model data
        window.location.reload();
      }
      
      setIsEditingAbout(false);
      setShowAboutDialog(false);
    }
  });

  const handleSaveAbout = () => {
    const jsonData = JSON.stringify(profileData);
    updateAboutMutation.mutate({ about_me: jsonData });
  };

  const handleCancelAbout = () => {
    loadProfileData();
    setIsEditingAbout(false);
    setShowAboutDialog(false);
  };

  const formatProfileForDisplay = () => {
    if (!model?.about_me) return "Click edit to update your profile information";
    
    try {
      const data = JSON.parse(model.about_me);
      
      // Check if any field has actual content
      const hasContent = Object.values(data).some(value => value && value.trim() !== "");
      
      if (!hasContent) {
        return "Click edit to update your profile information";
      }
      
      let display = "";
      
      if (data.age || data.dob) {
        display += `Age: ${data.age || "N/A"} | DOB: ${data.dob || "N/A"}\n`;
      }
      if (data.origin) display += `From: ${data.origin}\n`;
      if (data.current_location) display += `Living: ${data.current_location}\n`;
      if (data.height || data.bra_size) {
        display += `Height: ${data.height || "N/A"} | Bra: ${data.bra_size || "N/A"}\n`;
      }
      if (data.personality) display += `\nPersonality: ${data.personality}\n`;
      if (data.hobbies) display += `Hobbies: ${data.hobbies}\n`;
      
      return display.trim();
    } catch (error) {
      return "Click edit to update your profile information";
    }
  };

  return (
    <>
      <Card className="bg-white rounded-2xl shadow-sm border border-[--border] h-full w-full flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-semibold text-[--text-primary]">
            Your Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 flex-1 flex flex-col">
          <div>
            <p className="text-xs text-[--text-secondary] mb-1">Display Name</p>
            <p className="font-medium text-[--text-primary] break-words">{model.display_name}</p>
          </div>
          {model.of_account_handle && (
            <div>
              <p className="text-xs text-[--text-secondary] mb-1">OnlyFans Handle</p>
              <p className="font-medium text-[--text-primary] break-words">{model.of_account_handle}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-[--text-secondary] mb-1">Email</p>
            <p className="font-medium text-[--text-primary] break-words">{user?.email || 'Loading...'}</p>
          </div>
          <div>
            <p className="text-xs text-[--text-secondary] mb-1">Date Signed</p>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[--text-secondary]" />
              <p className="font-medium text-[--text-primary]">
                {model.signed_at ? format(new Date(model.signed_at), "dd MMM yyyy") : "—"}
              </p>
            </div>
          </div>

          <div className="border-t pt-4 flex-1 flex flex-col relative min-h-[120px]">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-[--text-secondary]">About Me</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsEditingAbout(true);
                  setShowAboutDialog(true);
                }}
                className="rounded-xl h-7 px-2"
              >
                <Pencil className="w-3 h-3 mr-1" />
                Edit
              </Button>
            </div>
            <div className="flex-1 overflow-hidden relative">
              <p className="text-sm text-[--text-secondary] whitespace-pre-wrap break-words line-clamp-3">
                {formatProfileForDisplay()}
              </p>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setShowAboutDialog(true)}
                className="absolute bottom-0 right-0 h-6 w-6 rounded-lg hover:bg-gray-100"
              >
                <Maximize2 className="w-3 h-3 text-[--text-secondary]" />
              </Button>
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t">
            {contract && (
              <Button
                variant="outline"
                className="flex-1 rounded-xl text-sm"
                onClick={() => window.open(contract.file_url, "_blank")}
              >
                <FileText className="w-4 h-4 mr-2" />
                View Contract
              </Button>
            )}
            <Button
              variant="outline"
              className="flex-1 rounded-xl text-sm"
              onClick={() => setShowAccessDialog(true)}
            >
              <Shield className="w-4 h-4 mr-2" />
              Manage Access
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Full Profile Form Dialog */}
      <Dialog open={showAboutDialog} onOpenChange={(open) => {
        if (!open && isEditingAbout) {
          setIsEditingAbout(false);
          loadProfileData();
        }
        setShowAboutDialog(open);
      }}>
        <DialogContent className="rounded-2xl bg-white max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">
              {isEditingAbout ? "Edit Profile Information" : "Profile Information"}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[70vh] pr-4">
            {isEditingAbout ? (
              <div className="space-y-6 p-4">
                <div className="space-y-4">
                  <h3 className="font-semibold text-[--text-primary]">Personal Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="age">Age</Label>
                      <Input
                        id="age"
                        value={profileData.age}
                        onChange={(e) => setProfileData({...profileData, age: e.target.value})}
                        className="rounded-xl"
                        placeholder="25"
                      />
                    </div>
                    <div>
                      <Label htmlFor="dob">DOB</Label>
                      <Input
                        id="dob"
                        type="date"
                        value={profileData.dob}
                        onChange={(e) => setProfileData({...profileData, dob: e.target.value})}
                        className="rounded-xl"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="origin">Where are you originally from (background)</Label>
                    <Input
                      id="origin"
                      value={profileData.origin}
                      onChange={(e) => setProfileData({...profileData, origin: e.target.value})}
                      className="rounded-xl"
                      placeholder="Los Angeles, California"
                    />
                  </div>
                  <div>
                    <Label htmlFor="current_location">Where are you currently living</Label>
                    <Input
                      id="current_location"
                      value={profileData.current_location}
                      onChange={(e) => setProfileData({...profileData, current_location: e.target.value})}
                      className="rounded-xl"
                      placeholder="Miami, Florida"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="height">Height</Label>
                      <Input
                        id="height"
                        value={profileData.height}
                        onChange={(e) => setProfileData({...profileData, height: e.target.value})}
                        className="rounded-xl"
                        placeholder="5'6&quot;"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bra_size">Bra Size</Label>
                      <Input
                        id="bra_size"
                        value={profileData.bra_size}
                        onChange={(e) => setProfileData({...profileData, bra_size: e.target.value})}
                        className="rounded-xl"
                        placeholder="34C"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold text-[--text-primary]">Content Preferences</h3>
                  <div>
                    <Label htmlFor="content_dos_donts">DO's and DON'Ts on content and customs</Label>
                    <Textarea
                      id="content_dos_donts"
                      value={profileData.content_dos_donts}
                      onChange={(e) => setProfileData({...profileData, content_dos_donts: e.target.value})}
                      className="rounded-xl resize-none"
                      rows={4}
                      placeholder="DO: Solo content, lingerie shoots, etc.&#10;DON'T: No face showing, no extreme content, etc."
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold text-[--text-primary]">Personality & Interests</h3>
                  <div>
                    <Label htmlFor="personality">General Personality</Label>
                    <Textarea
                      id="personality"
                      value={profileData.personality}
                      onChange={(e) => setProfileData({...profileData, personality: e.target.value})}
                      className="rounded-xl resize-none"
                      rows={3}
                      placeholder="Bubbly, outgoing, flirty..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="portrayal">How you want to be portrayed as</Label>
                    <Textarea
                      id="portrayal"
                      value={profileData.portrayal}
                      onChange={(e) => setProfileData({...profileData, portrayal: e.target.value})}
                      className="rounded-xl resize-none"
                      rows={3}
                      placeholder="Girl next door, sophisticated, playful..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="hobbies">Hobbies</Label>
                    <Input
                      id="hobbies"
                      value={profileData.hobbies}
                      onChange={(e) => setProfileData({...profileData, hobbies: e.target.value})}
                      className="rounded-xl"
                      placeholder="Yoga, traveling, photography..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="likes">Likes</Label>
                    <Input
                      id="likes"
                      value={profileData.likes}
                      onChange={(e) => setProfileData({...profileData, likes: e.target.value})}
                      className="rounded-xl"
                      placeholder="Beach days, sushi, sunset..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="dislikes">Dislikes</Label>
                    <Input
                      id="dislikes"
                      value={profileData.dislikes}
                      onChange={(e) => setProfileData({...profileData, dislikes: e.target.value})}
                      className="rounded-xl"
                      placeholder="Cold weather, spicy food..."
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold text-[--text-primary]">Price List for Content</h3>
                  <p className="text-xs text-[--text-secondary]">Put N/A if you don't offer the content below. Can be a price range e.g. $45-$65</p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price_tit_pics">Tit Pics</Label>
                      <Input
                        id="price_tit_pics"
                        value={profileData.price_tit_pics}
                        onChange={(e) => setProfileData({...profileData, price_tit_pics: e.target.value})}
                        className="rounded-xl"
                        placeholder="$20-$30 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_ass_pics">Ass Pics</Label>
                      <Input
                        id="price_ass_pics"
                        value={profileData.price_ass_pics}
                        onChange={(e) => setProfileData({...profileData, price_ass_pics: e.target.value})}
                        className="rounded-xl"
                        placeholder="$20-$30 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_pussy_pics">Pussy Pics</Label>
                      <Input
                        id="price_pussy_pics"
                        value={profileData.price_pussy_pics}
                        onChange={(e) => setProfileData({...profileData, price_pussy_pics: e.target.value})}
                        className="rounded-xl"
                        placeholder="$30-$40 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_solo_videos">Solo Videos</Label>
                      <Input
                        id="price_solo_videos"
                        value={profileData.price_solo_videos}
                        onChange={(e) => setProfileData({...profileData, price_solo_videos: e.target.value})}
                        className="rounded-xl"
                        placeholder="$50-$100 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_teasers">Teasers</Label>
                      <Input
                        id="price_teasers"
                        value={profileData.price_teasers}
                        onChange={(e) => setProfileData({...profileData, price_teasers: e.target.value})}
                        className="rounded-xl"
                        placeholder="$15-$25 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_bg_content">B/G Content</Label>
                      <Input
                        id="price_bg_content"
                        value={profileData.price_bg_content}
                        onChange={(e) => setProfileData({...profileData, price_bg_content: e.target.value})}
                        className="rounded-xl"
                        placeholder="$100-$200 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_bb_content">B/B Content</Label>
                      <Input
                        id="price_bb_content"
                        value={profileData.price_bb_content}
                        onChange={(e) => setProfileData({...profileData, price_bb_content: e.target.value})}
                        className="rounded-xl"
                        placeholder="$100-$200 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_gg_content">G/G Content</Label>
                      <Input
                        id="price_gg_content"
                        value={profileData.price_gg_content}
                        onChange={(e) => setProfileData({...profileData, price_gg_content: e.target.value})}
                        className="rounded-xl"
                        placeholder="$100-$200 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_5min_videos">5 Min Videos</Label>
                      <Input
                        id="price_5min_videos"
                        value={profileData.price_5min_videos}
                        onChange={(e) => setProfileData({...profileData, price_5min_videos: e.target.value})}
                        className="rounded-xl"
                        placeholder="$45-$65 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_10min_videos">10 Min Videos</Label>
                      <Input
                        id="price_10min_videos"
                        value={profileData.price_10min_videos}
                        onChange={(e) => setProfileData({...profileData, price_10min_videos: e.target.value})}
                        className="rounded-xl"
                        placeholder="$80-$120 or N/A"
                      />
                    </div>
                    <div>
                      <Label htmlFor="price_15min_videos">15 Min Videos</Label>
                      <Input
                        id="price_15min_videos"
                        value={profileData.price_15min_videos}
                        onChange={(e) => setProfileData({...profileData, price_15min_videos: e.target.value})}
                        className="rounded-xl"
                        placeholder="$120-$180 or N/A"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveAbout}
                    disabled={updateAboutMutation.isPending}
                    className="flex-1 bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Profile
                  </Button>
                  <Button
                    onClick={handleCancelAbout}
                    variant="outline"
                    className="flex-1 rounded-xl"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6 p-4">
                {(() => {
                  try {
                    const data = JSON.parse(model.about_me);
                    const hasData = Object.values(data).some(v => v && v.trim() !== "");
                    
                    if (!hasData) {
                      return (
                        <div className="text-center py-8">
                          <p className="text-[--text-secondary] mb-4">No profile information yet.</p>
                          <Button
                            onClick={() => setIsEditingAbout(true)}
                            className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                          >
                            <Pencil className="w-4 h-4 mr-2" />
                            Add Profile Information
                          </Button>
                        </div>
                      );
                    }

                    return (
                      <>
                        <div className="space-y-3">
                          <h3 className="font-semibold text-[--text-primary] border-b pb-2">Personal Information</h3>
                          {data.age && <p className="text-sm"><span className="font-medium">Age:</span> {data.age}</p>}
                          {data.dob && <p className="text-sm"><span className="font-medium">DOB:</span> {data.dob}</p>}
                          {data.origin && <p className="text-sm"><span className="font-medium">Originally From:</span> {data.origin}</p>}
                          {data.current_location && <p className="text-sm"><span className="font-medium">Currently Living:</span> {data.current_location}</p>}
                          {data.height && <p className="text-sm"><span className="font-medium">Height:</span> {data.height}</p>}
                          {data.bra_size && <p className="text-sm"><span className="font-medium">Bra Size:</span> {data.bra_size}</p>}
                        </div>

                        {data.content_dos_donts && (
                          <div className="space-y-3">
                            <h3 className="font-semibold text-[--text-primary] border-b pb-2">Content Preferences</h3>
                            <p className="text-sm whitespace-pre-wrap">{data.content_dos_donts}</p>
                          </div>
                        )}

                        <div className="space-y-3">
                          <h3 className="font-semibold text-[--text-primary] border-b pb-2">Personality & Interests</h3>
                          {data.personality && <p className="text-sm"><span className="font-medium">Personality:</span> {data.personality}</p>}
                          {data.portrayal && <p className="text-sm"><span className="font-medium">Portrayed as:</span> {data.portrayal}</p>}
                          {data.hobbies && <p className="text-sm"><span className="font-medium">Hobbies:</span> {data.hobbies}</p>}
                          {data.likes && <p className="text-sm"><span className="font-medium">Likes:</span> {data.likes}</p>}
                          {data.dislikes && <p className="text-sm"><span className="font-medium">Dislikes:</span> {data.dislikes}</p>}
                        </div>

                        <div className="space-y-3">
                          <h3 className="font-semibold text-[--text-primary] border-b pb-2">Price List</h3>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            {data.price_tit_pics && <p><span className="font-medium">Tit Pics:</span> {data.price_tit_pics}</p>}
                            {data.price_ass_pics && <p><span className="font-medium">Ass Pics:</span> {data.price_ass_pics}</p>}
                            {data.price_pussy_pics && <p><span className="font-medium">Pussy Pics:</span> {data.price_pussy_pics}</p>}
                            {data.price_solo_videos && <p><span className="font-medium">Solo Videos:</span> {data.price_solo_videos}</p>}
                            {data.price_teasers && <p><span className="font-medium">Teasers:</span> {data.price_teasers}</p>}
                            {data.price_bg_content && <p><span className="font-medium">B/G Content:</span> {data.price_bg_content}</p>}
                            {data.price_bb_content && <p><span className="font-medium">B/B Content:</span> {data.price_bb_content}</p>}
                            {data.price_gg_content && <p><span className="font-medium">G/G Content:</span> {data.price_gg_content}</p>}
                            {data.price_5min_videos && <p><span className="font-medium">5 Min Videos:</span> {data.price_5min_videos}</p>}
                            {data.price_10min_videos && <p><span className="font-medium">10 Min Videos:</span> {data.price_10min_videos}</p>}
                            {data.price_15min_videos && <p><span className="font-medium">15 Min Videos:</span> {data.price_15min_videos}</p>}
                          </div>
                        </div>

                        <Button
                          onClick={() => setIsEditingAbout(true)}
                          variant="outline"
                          className="w-full rounded-xl"
                        >
                          <Pencil className="w-4 h-4 mr-2" />
                          Edit Profile
                        </Button>
                      </>
                    );
                  } catch (error) {
                    return (
                      <div className="text-center py-8">
                        <p className="text-[--text-secondary] mb-4">No profile information yet.</p>
                        <Button
                          onClick={() => setIsEditingAbout(true)}
                          className="bg-[--primary] hover:bg-[--primary-dark] rounded-xl"
                        >
                          <Pencil className="w-4 h-4 mr-2" />
                          Add Profile Information
                        </Button>
                      </div>
                    );
                  }
                })()}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Access Dialog */}
      <Dialog open={showAccessDialog} onOpenChange={setShowAccessDialog}>
        <DialogContent className="rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-[--text-primary]">Data Access Information</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-[--text-secondary]">
              Your data is securely stored and only accessible by:
            </p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm">
                <Shield className="w-4 h-4 mt-0.5 text-[--primary]" />
                <span>You (the model)</span>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <Shield className="w-4 h-4 mt-0.5 text-[--primary]" />
                <span>ONLYFWB agency administrators</span>
              </li>
            </ul>
            <p className="text-sm text-[--text-secondary]">
              No other models can view your information. All data is encrypted and handled
              according to our privacy policy.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
