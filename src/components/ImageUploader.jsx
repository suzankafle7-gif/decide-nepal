import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export function ImageUploader({ onImageUpload, initialImage = null }) {
  const [imageFile, setImageFile] = useState(initialImage);
  const [imagePreview, setImagePreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.match('image/(jpeg|png|webp)')) {
      alert('Please upload a JPEG, PNG, or WebP image file.');
      return;
    }

    // Validate file size (limit to 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('Image file size must be less than 10MB.');
      return;
    }

    setImageFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    onImageUpload(null);
    // Reset file input
    const fileInput = document.getElementById('image-upload');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const compressImage = async (file) => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions maintaining aspect ratio
        let width = img.width;
        let height = img.height;

        if (width > 1080) {
          height = Math.round((height * 1080) / width);
          width = 1080;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw image with compression
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to compressed JPEG (80% quality)
        canvas.toBlob(resolve, 'image/jpeg', 0.8);
      };

      img.src = URL.createObjectURL(file);
    });
  };

  const uploadImage = async () => {
    if (!imageFile) return;

    try {
      setIsUploading(true);

      // Compress the image before upload
      const compressedBlob = await compressImage(imageFile);

      // Generate unique filename
      const timestamp = Date.now();
      const fileName = `poll-${timestamp}-${imageFile.name}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('poll-images')
        .upload(fileName, compressedBlob, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        throw new Error(`Image upload failed: ${error.message}`);
      }

      // Get public URL
      const { data: publicUrlData, error: urlError } = supabase.storage
        .from('poll-images')
        .getPublicUrl(data.key);

      if (urlError) {
        throw new Error(`Failed to get public URL: ${urlError.message}`);
      }

      onImageUpload(publicUrlData.publicUrl);
      return publicUrlData.publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-zinc-700 mb-1">
        Image (optional)
      </label>

      <div className="mb-3">
        <input
          id="image-upload"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageUpload}
          className="hidden"
        />
        <label htmlFor="image-upload" className="cursor-pointer inline-flex items-center px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent">
          <span>Choose Image</span>
        </label>
        <p className="mt-1 text-xs text-zinc-500">JPEG, PNG, or WebP (max 10MB)</p>
      </div>

      {imagePreview && (
        <div className="mt-2 relative">
          <img
            src={imagePreview}
            alt="Preview"
            className="rounded-lg object-cover w-full max-h-64 border border-zinc-200"
          />
          <button
            type="button"
            onClick={removeImage}
            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
            aria-label="Remove image"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}