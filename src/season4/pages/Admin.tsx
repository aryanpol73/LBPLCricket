
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Shield, Trash2, Upload } from "lucide-react";
import { ProfilesAdmin } from "@/season4/components/admin/ProfilesAdmin";
import { SquadsAdmin } from "@/season4/components/admin/SquadsAdmin";
import { FixturesAdmin } from "@/season4/components/admin/FixturesAdmin";
import { PointsAdmin } from "@/season4/components/admin/PointsAdmin";
import { ScorecardsAdmin } from "@/season4/components/admin/ScorecardsAdmin";
import { LiveScoringAdmin } from "@/season4/components/admin/LiveScoringAdmin";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/season4/data/client";
import { supabase as database } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { panelClass } from "@/season4/components/admin/adminUi";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/season4/config/features";

const TABS = ["squads", "profiles", "fixtures", "live", "points", "scorecards", "gallery"] as const;

const tabClass = cn(auroraSwitchTrigger, "min-h-11 px-1 text-sm sm:text-base");

const Admin = () => {
  // The open tab lives in the address, so a refresh or the back button keeps the admin's place
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t === params.get("tab")) ?? "squads";

  // Season 4 teams, shared by every Season 4 admin screen
  const teams = useQuery({
    queryKey: ["s4-admin", "teams"],
    queryFn: async () => {
      const { data, error } = await database.from("s4_teams").select("id, name, display_order").order("display_order").order("id");
      if (error) throw error;
      return data;
    },
  });

  // Gallery state
  const [galleryImages, setGalleryImages] = useState<any[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    loadGalleryImages();
  }, []);

  // Gallery CRUD
  const loadGalleryImages = async () => {
    const { data } = await supabase
      .from('gallery_images')
      .select('*')
      .order('display_order')
      .order('created_at', { ascending: false });
    setGalleryImages(data || []);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast.error("File too large. Maximum size is 5MB.");
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Invalid file type. Only JPG, PNG, WebP, and GIF are allowed.");
      return;
    }

    setUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('gallery')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('gallery')
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase
        .from('gallery_images')
        .insert({ image_url: publicUrl, display_order: galleryImages.length });

      if (insertError) throw insertError;

      toast.success("Image uploaded!");
      loadGalleryImages();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const deleteGalleryImage = async (id: string, imageUrl: string) => {
    if (!confirm("Delete this image?")) return;
    
    try {
      // Extract file path from URL
      const urlParts = imageUrl.split('/');
      const filePath = urlParts[urlParts.length - 1];

      // Delete from storage
      await supabase.storage.from('gallery').remove([filePath]);

      // Delete from database
      const { error } = await supabase.from('gallery_images').delete().eq('id', id);
      if (error) throw error;

      toast.success("Image deleted!");
      loadGalleryImages();
    } catch (error: any) {
      toast.error(error.message);
    }
  };


  return (
    <div className="s4-admin-bg min-h-screen">
      <div className="container mx-auto max-w-5xl px-4 pb-10 pt-4 md:pt-6">
        <div className="mb-3 flex items-center gap-3 md:mb-5">
          <Shield className="size-7 text-white" />
          <h1 className="s4-heading text-2xl font-extrabold md:text-4xl">Admin Panel</h1>
        </div>


        {teams.isError ? <p className="mb-4 text-sm text-destructive">Couldn't load the Season 4 teams.</p> : null}

        <Tabs
          value={tab}
          onValueChange={(v) => setParams((prev) => { const next = new URLSearchParams(prev); next.set("tab", v); return next; }, { replace: true })}
          className="w-full"
        >
          {/* Every tab is in view on a phone: nothing to swipe for */}
          <TabsList className="mb-3 md:mb-5 grid h-auto w-full grid-cols-3 gap-1 rounded-2xl border-white/15 bg-s4-ground/70 md:grid-flow-col md:auto-cols-fr md:grid-cols-none">
            <TabsTrigger value="squads" className={tabClass}>Squads</TabsTrigger>
            <TabsTrigger value="profiles" className={tabClass}>Profiles</TabsTrigger>
            <TabsTrigger value="fixtures" className={tabClass}>Fixtures</TabsTrigger>
            <TabsTrigger value="live" className={tabClass}>Live Scoring</TabsTrigger>
            <TabsTrigger value="points" className={tabClass}>Points</TabsTrigger>
            <TabsTrigger value="scorecards" className={tabClass}>Scorecards</TabsTrigger>
            {FEATURES.gallery && <TabsTrigger value="gallery" className={tabClass}>Gallery</TabsTrigger>}
          </TabsList>

          <TabsContent value="squads"><SquadsAdmin teams={teams.data ?? []} /></TabsContent>
          <TabsContent value="profiles"><ProfilesAdmin teams={teams.data ?? []} /></TabsContent>
          <TabsContent value="fixtures"><FixturesAdmin teams={teams.data ?? []} /></TabsContent>
          <TabsContent value="live"><LiveScoringAdmin teams={teams.data ?? []} /></TabsContent>
          <TabsContent value="points"><PointsAdmin teams={teams.data ?? []} /></TabsContent>
          <TabsContent value="scorecards"><ScorecardsAdmin teams={teams.data ?? []} /></TabsContent>

          {/* Gallery Tab */}
          <TabsContent value="gallery">
            <Card className={panelClass}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Manage Gallery</h2>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="gallery-upload"
                  />
                  <Button asChild disabled={uploadingImage}>
                    <label htmlFor="gallery-upload" className="cursor-pointer">
                      <Upload className="mr-2" size={16} />
                      {uploadingImage ? 'Uploading...' : 'Upload Image'}
                    </label>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {galleryImages.map((image) => (
                  <Card key={image.id} className="overflow-hidden">
                    <img
                      src={image.image_url}
                      alt={image.title || 'Gallery image'}
                      className="w-full aspect-video object-cover"
                    />
                    <div className="p-2 flex justify-between items-center">
                      <span className="text-xs text-muted-foreground truncate">
                        {image.title || 'Untitled'}
                      </span>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteGalleryImage(image.id, image.image_url)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
