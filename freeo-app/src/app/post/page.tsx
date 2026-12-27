'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, ImagePlus, X, Loader2, CheckCircle, Eye, MessageCircle, Copy, Check } from 'lucide-react';
import { items, auth } from '@/lib/data';
import { CATEGORIES, CONDITIONS } from '@/lib/utils';
import type { Profile, Item } from '@/lib/types';
import { profiles } from '@/lib/data';
import { compressImage, isValidImageFile } from '@/lib/imageUtils';
import { sendSMSNotification, generateItemPostedMessage } from '@/lib/smsService';
import { TIER_1_CITIES, TIER_2_CITIES_BY_STATE, getAllCities } from '@/lib/locationUtils';

export default function PostAdPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [postedItem, setPostedItem] = useState<Item | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Hidden file inputs
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Furniture');
  const [condition, setCondition] = useState<'Like New' | 'Good' | 'Fair / Needs Minor Repair'>('Good');
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [pickupWindow, setPickupWindow] = useState('');
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [phone, setPhone] = useState('');
  const [photos, setPhotos] = useState<string[]>([]); // Base64 data URLs

  useEffect(() => {
    checkAuthAndLoadUser();
  }, []);

  async function checkAuthAndLoadUser() {
    const userId = await auth.getCurrentUser();
    if (!userId) {
      // Redirect to auth page if not signed in
      router.push('/auth');
      return;
    }
    const profile = await profiles.getProfile(userId);
    setCurrentUser(profile);

    // Pre-fill with user's defaults
    if (profile) {
      // Try to extract city from user's existing locality
      const userLocality = profile.locality || '';
      const parts = userLocality.split(',').map(p => p.trim());
      if (parts.length > 1) {
        // Format like "KR Puram, Bengaluru"
        setNeighborhood(parts[0]);
        setCity(parts[1]);
      } else if (parts.length === 1) {
        // Only city provided
        setCity(parts[0]);
      }
      setPhone(profile.phone_private || '');
    }
  }

  async function handleFileSelect(files: FileList | null) {
    if (!files || files.length === 0) return;

    const remainingSlots = 4 - photos.length;
    if (remainingSlots === 0) {
      alert('Maximum 4 photos allowed');
      return;
    }

    setCompressing(true);

    try {
      const newPhotos: string[] = [];
      const filesToProcess = Math.min(files.length, remainingSlots);

      for (let i = 0; i < filesToProcess; i++) {
        const file = files[i];

        // Validate file type
        if (!isValidImageFile(file)) {
          alert(`${file.name} is not a valid image file`);
          continue;
        }

        // Validate file size (max 20MB original)
        if (file.size > 20 * 1024 * 1024) {
          alert(`${file.name} is too large (max 20MB)`);
          continue;
        }

        try {
          // Compress image
          const compressedDataUrl = await compressImage(file);
          newPhotos.push(compressedDataUrl);
        } catch (error) {
          console.error('Error compressing image:', error);
          alert(`Failed to process ${file.name}`);
        }
      }

      setPhotos([...photos, ...newPhotos]);
    } finally {
      setCompressing(false);
      // Reset input values so same file can be selected again
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  }

  function handleRemovePhoto(index: number) {
    setPhotos(photos.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!currentUser) {
      alert('Please sign in to post an item');
      return;
    }

    if (!title.trim() || !description.trim() || !city.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    if (photos.length === 0) {
      const confirmWithoutPhotos = confirm('No photos added. Items with photos get more requests. Post anyway?');
      if (!confirmWithoutPhotos) return;
    }

    setLoading(true);

    // Build locality string: "Neighborhood, City" or just "City"
    const localityString = neighborhood.trim()
      ? `${neighborhood.trim()}, ${city.trim()}`
      : city.trim();

    const newItem = await items.create(
      {
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        locality: localityString,
        pickup_window: pickupWindow.trim() || 'Flexible',
        pickup_instructions_private: pickupInstructions.trim(),
        images: photos, // Store base64 data URLs
      },
      currentUser.id
    );

    setLoading(false);

    if (newItem) {
      // Send SMS notification if enabled
      if (currentUser.sms_notifications && currentUser.phone_private) {
        const message = generateItemPostedMessage(title.trim());
        await sendSMSNotification(currentUser.phone_private, message, 'item_posted');
      }

      // Show success modal with share options
      setPostedItem(newItem);
      setShowSuccessModal(true);

      // Don't redirect immediately - let user share first
    } else {
      alert('Failed to post item. Please try again.');
    }
  }

  const handleWhatsAppShare = () => {
    if (!postedItem) return;
    const url = `${window.location.origin}/item/${postedItem.short_code || postedItem.id}`;
    const shareText = `Giving away for FREE on freeO: ${postedItem.title} (${postedItem.condition}) in ${postedItem.locality}. Check it out: ${url}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleCopyLink = async () => {
    if (!postedItem) return;
    const url = `${window.location.origin}/item/${postedItem.short_code || postedItem.id}`;
    try {
      // Ensure we're only copying the URL, nothing else
      await navigator.clipboard.writeText(url.trim());
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback
      const textArea = document.createElement('textarea');
      textArea.value = url.trim();
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2000);
      } catch (error) {
        console.error('Fallback copy failed:', error);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleViewListing = () => {
    if (!postedItem) return;
    router.push(`/item/${postedItem.short_code || postedItem.id}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-sm border border-[#E5E7EB] p-6">
        <h1 className="text-2xl font-bold text-[#2C302E] mb-6">Post a Free Item</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Photo Capture Section */}
          <div>
            <label className="block text-sm font-medium text-[#2C302E] mb-2">
              Photos <span className="text-xs text-[#6B726E]">({photos.length} / 4 photos added)</span>
            </label>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              {/* Take Photo Button (Mobile Camera) */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={photos.length >= 4 || compressing}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-[#4F6D5E] hover:bg-[#3F594C] text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-5 h-5" />
                <span>Take Photo</span>
              </button>

              {/* Upload from Gallery Button */}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={photos.length >= 4 || compressing}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white hover:bg-[#FAF9F6] text-[#4F6D5E] border-2 border-[#4F6D5E] rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ImagePlus className="w-5 h-5" />
                <span>Upload from Gallery</span>
              </button>

              {/* Hidden file inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFileSelect(e.target.files)}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFileSelect(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Compressing State */}
            {compressing && (
              <div className="flex items-center gap-2 text-[#4F6D5E] mb-4 p-3 bg-[#EAF0EC] rounded-lg">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm font-medium">Compressing images...</span>
              </div>
            )}

            {/* Photo Preview Grid */}
            {photos.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {photos.map((photo, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square bg-[#FAF9F6] rounded-lg overflow-hidden border-2 border-[#EAE4DC] group hover:border-[#C9A98D] transition-colors"
                  >
                    <img
                      src={photo}
                      alt={`Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />

                    {/* Cover Badge (first photo) */}
                    {idx === 0 && (
                      <div className="absolute top-2 left-2 bg-[#4F6D5E] text-white text-xs font-semibold px-2 py-1 rounded">
                        Cover
                      </div>
                    )}

                    {/* Remove Button */}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      title="Remove photo"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    {/* Photo Number */}
                    <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded">
                      {idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-[#6B726E] mt-2">
              📱 Use your phone camera to capture items directly, or upload existing photos. Images are automatically compressed.
            </p>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-[#2C302E] mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Wooden Study Desk with Drawer"
              className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-[#2C302E] mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the item, its condition, dimensions, etc."
              className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
              rows={4}
              required
            />
          </div>

          {/* Category and Condition */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2C302E] mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
                required
              >
                {CATEGORIES.filter((c) => c !== 'All Items').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#2C302E] mb-1">
                Condition <span className="text-red-500">*</span>
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as any)}
                className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
                required
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Locality */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2C302E] mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
                required
              >
                <option value="">Select your city</option>
                <optgroup label="Major Cities (Tier 1)">
                  {TIER_1_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName}>
                      {cityName}
                    </option>
                  ))}
                </optgroup>
                {Object.entries(TIER_2_CITIES_BY_STATE).map(([state, cities]) => (
                  <optgroup key={state} label={state}>
                    {cities.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <p className="text-xs text-[#6B726E] mt-1">This will be shown publicly</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#2C302E] mb-1">
                Neighborhood / Area <span className="text-xs text-[#6B726E]">(Optional)</span>
              </label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g., Indiranagar, KR Puram"
                className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
              />
              <p className="text-xs text-[#6B726E] mt-1">Helps nearby people find you</p>
            </div>
          </div>

          {/* Pickup Window */}
          <div>
            <label className="block text-sm font-medium text-[#2C302E] mb-1">
              Preferred Pickup Window
            </label>
            <input
              type="text"
              value={pickupWindow}
              onChange={(e) => setPickupWindow(e.target.value)}
              placeholder="e.g., Weekends, Evenings after 6 PM, Flexible"
              className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
            />
          </div>

          {/* Private Fields */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-4">
            <p className="text-sm font-semibold text-blue-900">Private Information (Only shared with approved requester)</p>

            <div>
              <label className="block text-sm font-medium text-[#2C302E] mb-1">
                Your Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#2C302E] mb-1">
                Exact Pickup Instructions
              </label>
              <textarea
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="e.g., Ground floor apartment, building has security gate, elevator available"
                className="w-full border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4F6D5E]/50"
                rows={2}
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 border border-[#E5E7EB] hover:bg-[#FAF9F6] py-3 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || compressing}
              className="flex-1 bg-[#4F6D5E] hover:bg-[#3F594C] text-white py-3 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Posting...' : 'Post Free Item'}
            </button>
          </div>
        </form>
      </div>

      {/* Success Modal */}
      {showSuccessModal && postedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            {/* Success Icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
            </div>

            {/* Title */}
            <h2 className="text-2xl font-bold text-center text-text-primary mb-2">
              Item Posted Successfully!
            </h2>
            <p className="text-center text-text-muted mb-6">
              Your listing is now live. Share it to reach more people!
            </p>

            {/* Share Buttons */}
            <div className="space-y-3">
              {/* Share on WhatsApp */}
              <button
                onClick={handleWhatsAppShare}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
              >
                <MessageCircle size={20} />
                <span>Share on WhatsApp</span>
              </button>

              {/* Copy Link */}
              <button
                onClick={handleCopyLink}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white border-2 border-primary text-primary hover:bg-hero rounded-lg font-medium transition-colors"
              >
                {linkCopied ? (
                  <>
                    <Check size={20} />
                    <span>Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={20} />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              {/* View Listing */}
              <button
                onClick={handleViewListing}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-primary hover:bg-primary-hover text-white rounded-lg font-medium transition-colors"
              >
                <Eye size={20} />
                <span>View Listing</span>
              </button>
            </div>

            {/* Skip/Close */}
            <button
              onClick={() => {
                setShowSuccessModal(false);
                router.push('/');
              }}
              className="w-full mt-4 text-sm text-text-muted hover:text-text-primary"
            >
              Skip, go to home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
