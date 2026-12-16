import { useState, useEffect } from "react";

import { Card } from "@/season4/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { SEASON } from "@/season4/config/season";
const Gallery = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [allGalleryImages, setAllGalleryImages] = useState<any[]>([]);
  useEffect(() => {
    loadGalleryImages();
  }, []);
  const loadGalleryImages = async () => {
    const {
      data
    } = await supabase.from('gallery_images').select('*').order('display_order').order('created_at', {
      ascending: false
    });
    setAllGalleryImages(data || []);
  };
  return <div className="min-h-screen s4-page-glow">
      
      
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h1 className="mb-3 text-center text-3xl font-extrabold text-white md:text-4xl">Gallery</h1>
          <p className="text-lg text-muted-foreground">
            Moments from LBPL {SEASON.label}, {SEASON.city} {SEASON.year}
          </p>
        </div>

        {/* Gallery Coming Soon */}
        <div className="flex flex-col items-center justify-center py-20">
          <p className="rounded-2xl bg-s4-card px-6 py-8 text-center text-xl font-semibold text-s4-lilac">Photos are coming soon</p>
        </div>
      </div>

      {/* Lightbox Modal */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-5xl p-0 bg-black/95 border-none">
          <button onClick={() => setSelectedImage(null)} className="absolute top-4 right-4 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors" aria-label="Close">
            <X className="w-6 h-6 text-white" />
          </button>
          {selectedImage && <img src={selectedImage} alt="Gallery lightbox" className="w-full h-auto max-h-[90vh] object-contain" />}
        </DialogContent>
      </Dialog>
    </div>;
};
export default Gallery;