import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Check,
  Loader2,
  AlertCircle,
  Move,
  Undo2,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_INPUT_BYTES = 5 * 1024 * 1024; // 5 MB raw input before client crop/compress
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB Supabase avatars bucket limit
const PREVIEW_FRAME_PX = 240;
const OUTPUT_SIZE_PX = 512;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function renderCroppedBlob(image, naturalSize, zoom, offset) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE_PX;
    canvas.height = OUTPUT_SIZE_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Could not initialize image cropper.'));
      return;
    }

    const baseScale = Math.max(
      PREVIEW_FRAME_PX / naturalSize.width,
      PREVIEW_FRAME_PX / naturalSize.height
    );
    const drawW = naturalSize.width * baseScale * zoom;
    const drawH = naturalSize.height * baseScale * zoom;
    const ratio = OUTPUT_SIZE_PX / PREVIEW_FRAME_PX;

    const dx = ((PREVIEW_FRAME_PX - drawW) / 2 + offset.x) * ratio;
    const dy = ((PREVIEW_FRAME_PX - drawH) / 2 + offset.y) * ratio;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, OUTPUT_SIZE_PX, OUTPUT_SIZE_PX);
    ctx.drawImage(image, dx, dy, drawW * ratio, drawH * ratio);

    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === 'image/webp') {
          resolve({ blob: webpBlob, mimeType: 'image/webp', ext: 'webp' });
          return;
        }
        canvas.toBlob(
          (jpegBlob) => {
            if (!jpegBlob) {
              reject(new Error('Failed to process cropped image.'));
              return;
            }
            resolve({ blob: jpegBlob, mimeType: 'image/jpeg', ext: 'jpg' });
          },
          'image/jpeg',
          0.88
        );
      },
      'image/webp',
      0.88
    );
  });
}

export default function AvatarUploader({
  avatarUrl,
  displayName,
  username,
  onAvatarChange,
}) {
  const { user, refreshProfile } = useAuth();
  const fileInputRef = useRef(null);
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const undoTimerRef = useRef(null);

  const [selectedSrc, setSelectedSrc] = useState(null);
  const [naturalSize, setNaturalSize] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [undoAvatarUrl, setUndoAvatarUrl] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    return () => {
      if (selectedSrc) {
        URL.revokeObjectURL(selectedSrc);
      }
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
      }
    };
  }, [selectedSrc]);

  useEffect(() => {
    if (!selectedSrc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape' && !uploading) {
        closeCropper();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [selectedSrc, uploading]);

  const clampOffset = useCallback((nextOffset, nextZoom, size) => {
    if (!size) return { x: 0, y: 0 };
    const baseScale = Math.max(
      PREVIEW_FRAME_PX / size.width,
      PREVIEW_FRAME_PX / size.height
    );
    const drawW = size.width * baseScale * nextZoom;
    const drawH = size.height * baseScale * nextZoom;
    const maxX = Math.max(0, (drawW - PREVIEW_FRAME_PX) / 2);
    const maxY = Math.max(0, (drawH - PREVIEW_FRAME_PX) / 2);
    return {
      x: clamp(nextOffset.x, -maxX, maxX),
      y: clamp(nextOffset.y, -maxY, maxY),
    };
  }, []);

  const closeCropper = () => {
    if (selectedSrc) {
      URL.revokeObjectURL(selectedSrc);
    }
    setSelectedSrc(null);
    setNaturalSize(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => {
    setError('');
    setSuccessMsg('');
    setConfirmingRemove(false);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported file format. Please select a JPEG, PNG, or WebP image.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_INPUT_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setError(`Image is too large (${sizeMb} MB). Maximum file size is 5 MB.`);
      e.target.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);
    setSelectedSrc(objectUrl);
  };

  const handleImageLoad = (e) => {
    const img = e.currentTarget;
    if (!img.naturalWidth || !img.naturalHeight) {
      setError('Could not read the selected image.');
      closeCropper();
      return;
    }
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (nextZoomValue) => {
    const clampedZoom = clamp(nextZoomValue, 1, 3);
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev, clampedZoom, naturalSize));
  };

  const handlePointerDown = (e) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(
      clampOffset(
        {
          x: dragRef.current.originX + dx,
          y: dragRef.current.originY + dy,
        },
        zoom,
        naturalSize
      )
    );
  };

  const handlePointerUp = (e) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleSaveCroppedAvatar = async () => {
    if (!user?.id || !imageRef.current || !naturalSize) return;
    setUploading(true);
    setError('');
    setSuccessMsg('');
    setUndoAvatarUrl('');

    try {
      const { blob, mimeType, ext } = await renderCroppedBlob(
        imageRef.current,
        naturalSize,
        zoom,
        offset
      );

      if (blob.size > MAX_AVATAR_BYTES) {
        throw new Error('Processed avatar exceeds the 2 MB storage limit. Try another image.');
      }

      const filePath = `${user.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const basePublicUrl = urlData?.publicUrl;
      if (!basePublicUrl) {
        throw new Error('Upload succeeded but could not resolve avatar URL.');
      }

      // Append cache-buster so browsers immediately show the upserted avatar
      const versionedUrl = `${basePublicUrl}?v=${Date.now()}`;

      const { error: profileError } = await supabase.from('profiles').upsert({
        id: user.id,
        avatar_url: versionedUrl,
        updated_at: new Date().toISOString(),
      });

      if (profileError) {
        throw profileError;
      }

      await refreshProfile();
      onAvatarChange?.(versionedUrl);
      setSuccessMsg('Profile photo updated.');
      closeCropper();
    } catch (err) {
      console.error('Avatar upload failed:', err);
      setError(
        err?.message ||
          'Could not upload your profile picture. Please check your connection and try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmRemoveAvatar = async () => {
    if (!user?.id || !avatarUrl || removing) return;
    const previousUrl = avatarUrl;
    setRemoving(true);
    setConfirmingRemove(false);
    setError('');
    setSuccessMsg('');

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          avatar_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      await refreshProfile();
      onAvatarChange?.('');
      setUndoAvatarUrl(previousUrl);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => {
        setUndoAvatarUrl('');
      }, 8000);
    } catch (err) {
      console.error('Avatar remove failed:', err);
      setError(err?.message || 'Could not remove profile photo. Please try again.');
    } finally {
      setRemoving(false);
    }
  };

  const handleUndoRemove = async () => {
    if (!user?.id || !undoAvatarUrl || restoring) return;
    const urlToRestore = undoAvatarUrl;
    setRestoring(true);
    setError('');

    try {
      const { error: restoreError } = await supabase
        .from('profiles')
        .update({
          avatar_url: urlToRestore,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (restoreError) throw restoreError;

      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setUndoAvatarUrl('');
      await refreshProfile();
      onAvatarChange?.(urlToRestore);
      setSuccessMsg('Profile photo restored.');
    } catch (err) {
      console.error('Avatar restore failed:', err);
      setError(err?.message || 'Could not restore previous profile photo.');
    } finally {
      setRestoring(false);
    }
  };

  let previewImgStyle = {};
  if (naturalSize) {
    const baseScale = Math.max(
      PREVIEW_FRAME_PX / naturalSize.width,
      PREVIEW_FRAME_PX / naturalSize.height
    );
    const drawW = naturalSize.width * baseScale * zoom;
    const drawH = naturalSize.height * baseScale * zoom;
    previewImgStyle = {
      width: `${drawW}px`,
      height: `${drawH}px`,
      left: `${(PREVIEW_FRAME_PX - drawW) / 2 + offset.x}px`,
      top: `${(PREVIEW_FRAME_PX - drawH) / 2 + offset.y}px`,
    };
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Choose profile picture"
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <UserAvatar
          src={avatarUrl}
          name={displayName}
          username={username}
          size="xl"
          className="ring-2 ring-zinc-200/90"
        />
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || removing || restoring}
              className="min-h-[44px] px-4 py-2 bg-[#0f294a] hover:bg-[#173b69] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors dn-tactile-btn dn-focus-ring disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              <span>{avatarUrl ? 'Replace photo' : 'Upload photo'}</span>
            </button>

            {avatarUrl && !confirmingRemove && (
              <button
                type="button"
                onClick={() => {
                  setConfirmingRemove(true);
                  setError('');
                  setSuccessMsg('');
                }}
                disabled={removing || uploading || restoring}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-zinc-700 hover:text-red-600 border border-zinc-200 hover:border-red-200 hover:bg-red-50 rounded-xl inline-flex items-center gap-2 transition-colors dn-focus-ring disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remove photo</span>
              </button>
            )}
          </div>

          {confirmingRemove && (
            <div
              role="region"
              aria-label="Confirm remove profile photo"
              className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs"
            >
              <span className="font-medium text-amber-900">Remove your profile photo?</span>
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setConfirmingRemove(false)}
                  disabled={removing}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 font-semibold hover:bg-zinc-50 dn-focus-ring"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRemoveAvatar}
                  disabled={removing}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold inline-flex items-center gap-1.5 dn-focus-ring disabled:opacity-60"
                >
                  {removing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span>{removing ? 'Removing...' : 'Yes, remove'}</span>
                </button>
              </div>
            </div>
          )}

          <p className="text-xs text-zinc-500">
            JPEG, PNG, or WebP. Drag and zoom to crop before saving.
          </p>
        </div>
      </div>

      {/* Undo toast after removing avatar */}
      {undoAvatarUrl && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl bg-zinc-900 text-white px-4 py-2.5 text-xs shadow-md"
        >
          <span>Profile photo removed.</span>
          <button
            type="button"
            onClick={handleUndoRemove}
            disabled={restoring}
            className="min-h-[44px] px-3 py-1.5 -my-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold inline-flex items-center gap-1.5 transition-colors dn-focus-ring disabled:opacity-50"
          >
            {restoring ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Undo2 className="h-3.5 w-3.5" />
            )}
            <span>{restoring ? 'Restoring...' : 'Undo'}</span>
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && !error && (
        <div
          role="status"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-medium text-emerald-700"
        >
          <Check className="h-3.5 w-3.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Crop & Preview Modal */}
      {selectedSrc && (
        <div
          className="dn-backdrop-surface fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-[3px]"
          onClick={() => !uploading && closeCropper()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Crop profile picture"
            className="dn-modal-surface bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md overflow-hidden border border-zinc-200/90"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 h-14 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">Adjust profile picture</h3>
              <button
                type="button"
                onClick={closeCropper}
                disabled={uploading}
                aria-label="Cancel crop"
                className="h-11 w-11 rounded-full inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors dn-focus-ring"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Circular Crop Viewport */}
              <div className="flex flex-col items-center gap-2.5">
                <div
                  className="relative rounded-full overflow-hidden bg-zinc-900 ring-4 ring-[#0f294a]/15 shadow-inner select-none cursor-grab active:cursor-grabbing"
                  style={{
                    width: `${PREVIEW_FRAME_PX}px`,
                    height: `${PREVIEW_FRAME_PX}px`,
                    touchAction: 'none',
                  }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >
                  <img
                    ref={imageRef}
                    src={selectedSrc}
                    alt="Avatar crop preview"
                    onLoad={handleImageLoad}
                    onError={() => {
                      setError('Could not load the selected image.');
                      closeCropper();
                    }}
                    draggable={false}
                    className="absolute max-w-none pointer-events-none select-none"
                    style={previewImgStyle}
                  />
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                  <Move className="h-3.5 w-3.5" />
                  <span>Drag image to reposition</span>
                </p>
              </div>

              {/* Zoom controls */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
                  <span>Zoom</span>
                  <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoom - 0.15)}
                    disabled={zoom <= 1 || uploading}
                    aria-label="Zoom out"
                    className="h-11 w-11 shrink-0 rounded-xl border border-zinc-200 inline-flex items-center justify-center text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 dn-focus-ring"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                    disabled={uploading}
                    aria-label="Zoom level"
                    className="flex-1 h-11 accent-[#0f294a] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoom + 0.15)}
                    disabled={zoom >= 3 || uploading}
                    aria-label="Zoom in"
                    className="h-11 w-11 shrink-0 rounded-xl border border-zinc-200 inline-flex items-center justify-center text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 dn-focus-ring"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                    }}
                    disabled={uploading}
                    aria-label="Reset crop"
                    title="Reset"
                    className="h-11 w-11 shrink-0 rounded-xl border border-zinc-200 inline-flex items-center justify-center text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 dn-focus-ring"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={closeCropper}
                  disabled={uploading}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors dn-focus-ring"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveCroppedAvatar}
                  disabled={uploading || !naturalSize}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0f294a] hover:bg-[#173b69] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors dn-tactile-btn dn-focus-ring disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Save photo</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
