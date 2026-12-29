'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Camera, Check, Copy, ImagePlus, Loader2, Lock, MessageCircle, X } from 'lucide-react';
import { items, auth, profiles } from '@/lib/data';
import { CATEGORIES, CONDITIONS, isValidPhone } from '@/lib/utils';
import type { Item, ItemCondition, Profile } from '@/lib/types';
import { compressImage, isValidImageFile } from '@/lib/imageUtils';
import { getAllCities } from '@/lib/locationUtils';
import { sendSMSNotification, generateItemPostedMessage } from '@/lib/smsService';
import CityOptions from '@/components/CityOptions';
import Dialog, { ConfirmDialog } from '@/components/Dialog';
import Field from '@/components/Field';
import { errorText, toast } from '@/components/Toaster';

const MAX_PHOTOS = 4;
const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024;

type Errors = Partial<Record<'photos' | 'title' | 'description' | 'category' | 'city' | 'phone' | 'form', string>>;

export default function PostAdPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [askAboutPhotos, setAskAboutPhotos] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [postedItem, setPostedItem] = useState<Item | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState<ItemCondition>('Good');
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [pickupWindow, setPickupWindow] = useState('');
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [phone, setPhone] = useState('');
  const [photos, setPhotos] = useState<string[]>([]); // Data URLs

  useEffect(() => {
    let current = true;
    (async () => {
      const userId = await auth.getCurrentUser();
      if (!current) return;
      if (!userId) {
        router.replace('/auth?next=/post');
        return;
      }
      const profile = await profiles.getProfile(userId);
      if (!current || !profile) return;
      setCurrentUser(profile);
      setPhone(profile.phone_private || '');
      // "KR Puram, Bengaluru" fills both fields; "Bengaluru" fills the city.
      const parts = (profile.locality || '').split(',').map((part) => part.trim());
      const last = parts[parts.length - 1];
      const knownCity = getAllCities().includes(last);
      if (knownCity) setCity(last);
      setNeighborhood((knownCity ? parts.slice(0, -1) : parts).join(', '));
    })().catch((error) => toast(errorText(error), 'error'));
    return () => {
      current = false;
    };
  }, [router]);

  async function addPhotos(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = ''; // So the same file can be chosen again.
    if (files.length === 0) return;
    setCompressing(true);
    const problems: string[] = [];
    const added: string[] = [];
    for (const file of files.slice(0, MAX_PHOTOS - photos.length)) {
      if (!isValidImageFile(file)) problems.push(`${file.name} is not a photo we can use.`);
      else if (file.size > MAX_ORIGINAL_BYTES) problems.push(`${file.name} is larger than 20 MB.`);
      else {
        try {
          added.push(await compressImage(file));
        } catch {
          problems.push(`${file.name} could not be read.`);
        }
      }
    }
    if (files.length > MAX_PHOTOS - photos.length) problems.push(`Only ${MAX_PHOTOS} photos fit on a listing.`);
    setPhotos((existing) => [...existing, ...added].slice(0, MAX_PHOTOS));
    setErrors((e) => ({ ...e, photos: problems.join(' ') || undefined }));
    setCompressing(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found: Errors = {};
    if (!title.trim()) found.title = 'Give your item a title.';
    if (!category) found.category = 'Choose a category.';
    if (!description.trim()) found.description = 'Add a short description.';
    if (!city) found.city = 'Choose your city.';
    if (phone.trim() && !isValidPhone(phone)) found.phone = 'Enter a 10-digit mobile number.';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (photos.length === 0) setAskAboutPhotos(true);
    else submit();
  }

  async function submit() {
    if (!currentUser) return;
    setAskAboutPhotos(false);
    setLoading(true);
    try {
      if (phone.trim() !== (currentUser.phone_private ?? '')) {
        await profiles.updateProfile(currentUser.id, { phone_private: phone.trim() || null });
      }
      const newItem = await items.create(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          condition,
          locality: neighborhood.trim() ? `${neighborhood.trim()}, ${city}` : city,
          pickup_window: pickupWindow.trim() || 'Flexible',
          pickup_instructions_private: pickupInstructions.trim(),
          images: photos, // Uploaded with the listing
        },
        currentUser.id
      );
      if (currentUser.sms_notifications && currentUser.phone_private) {
        await sendSMSNotification(currentUser.phone_private, generateItemPostedMessage(title.trim()), 'item_posted');
      }
      setPostedItem(newItem);
    } catch (error) {
      setErrors({ form: errorText(error) });
    }
    setLoading(false);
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

  const full = photos.length >= MAX_PHOTOS;
  const photoInput = (camera: boolean) => (
    <input
      type="file"
      accept="image/*"
      multiple={!camera}
      capture={camera ? 'environment' : undefined}
      disabled={compressing || full}
      onChange={(e) => addPhotos(e.currentTarget)}
      className="sr-only"
    />
  );
  const tile =
    'flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-primary/50 p-2 text-center text-sm font-medium text-primary hover:bg-hero has-focus-visible:outline-3 has-focus-visible:outline-primary';

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">Post a free item</h1>
      <p className="mt-1 text-text-muted">Takes about a minute. You choose who gets it.</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
        <section className="card p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Photos</h2>
          <p className="mb-3 text-sm text-text-muted">Up to {MAX_PHOTOS}. The first one is the cover.</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {photos.map((photo, i) => (
              <div key={photo} className="relative aspect-square overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a served image */}
                <img src={photo} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded bg-primary px-2 py-0.5 text-xs font-semibold text-white">Cover</span>}
                <button
                  type="button"
                  onClick={() => setPhotos(photos.filter((_, index) => index !== i))}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute right-0 top-0 flex size-11 items-center justify-center"
                >
                  <span className="flex size-7 items-center justify-center rounded-full bg-text-primary/85 text-white">
                    <X className="size-4" />
                  </span>
                </button>
              </div>
            ))}
            {!full && (
              <>
                <label className={tile}>
                  {photoInput(false)}
                  {compressing ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
                  {compressing ? 'Adding…' : 'Add photos'}
                </label>
                {/* Cameras are only offered on touch devices. */}
                <label className={`${tile} pointer-fine:hidden`}>
                  {photoInput(true)}
                  <Camera className="size-6" aria-hidden />
                  Take photo
                </label>
              </>
            )}
          </div>
          {errors.photos && <p role="alert" className="mt-3 text-sm text-danger">{errors.photos}</p>}
        </section>

        <section className="card space-y-4 p-4 sm:p-6">
          <h2 className="text-lg font-semibold">About the item</h2>
          <Field label="Title" error={errors.title}>
            {(props) => (
              <input {...props} type="text" maxLength={120} placeholder="Wooden study desk with drawer" value={title} onChange={(e) => setTitle(e.target.value)} />
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.category}>
              {(props) => (
                <select {...props} value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="" disabled>Choose one</option>
                  {CATEGORIES.slice(1).map((option) => <option key={option}>{option}</option>)}
                </select>
              )}
            </Field>
            <Field label="Condition">
              {(props) => (
                <select {...props} value={condition} onChange={(e) => setCondition(e.target.value as ItemCondition)}>
                  {CONDITIONS.map((option) => <option key={option}>{option}</option>)}
                </select>
              )}
            </Field>
          </div>
          <Field label="Description" hint="Size, age, and anything that needs repair." error={errors.description}>
            {(props) => (
              <textarea {...props} rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
            )}
          </Field>
        </section>

        <section className="card space-y-4 p-4 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">Pickup</h2>
            <p className="text-sm text-text-muted">Everyone can see this, so leave out your exact address.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" error={errors.city}>
              {(props) => (
                <select {...props} value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="" disabled>Choose your city</option>
                  <CityOptions />
                </select>
              )}
            </Field>
            <Field label="Neighbourhood" optional>
              {(props) => (
                <input {...props} type="text" maxLength={80} placeholder="Indiranagar" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} />
              )}
            </Field>
          </div>
          <Field label="Best time to collect" optional>
            {(props) => (
              <input {...props} type="text" maxLength={100} placeholder="Weekends, or evenings after 6" value={pickupWindow} onChange={(e) => setPickupWindow(e.target.value)} />
            )}
          </Field>
        </section>

        <section className="space-y-4 rounded-xl border border-primary/40 bg-hero p-4 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Lock className="size-5 text-primary" aria-hidden />Private details</h2>
            <p className="text-sm text-text-muted">Shown only to the one person you accept.</p>
          </div>
          <Field label="Phone / WhatsApp" optional hint="Saved to your profile." error={errors.phone}>
            {(props) => (
              <input {...props} type="tel" autoComplete="tel" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
            )}
          </Field>
          <Field label="Pickup instructions" optional>
            {(props) => (
              <textarea {...props} rows={2} maxLength={500} placeholder="Building name, floor, which gate to use" value={pickupInstructions} onChange={(e) => setPickupInstructions(e.target.value)} />
            )}
          </Field>
        </section>

        {errors.form && <p role="alert" className="rounded-lg border border-danger/40 bg-red-50 p-3 text-danger">{errors.form}</p>}
        <button type="submit" disabled={loading || compressing || !currentUser} className="btn btn-primary w-full text-lg">
          {loading ? 'Posting…' : 'Post free item'}
        </button>
      </form>

      {askAboutPhotos && (
        <ConfirmDialog
          title="Post without photos?"
          confirmLabel="Post anyway"
          cancelLabel="Add photos"
          onClose={() => setAskAboutPhotos(false)}
          onConfirm={submit}
        >
          People are more likely to ask for items they can see.
        </ConfirmDialog>
      )}

      {postedItem && (
        <Dialog title="Your item is posted" onClose={() => router.push('/')}>
          <p className="mb-5 text-text-muted">Share it so neighbours find it sooner. Requests will appear on the listing.</p>
          <div className="space-y-3">
            <button type="button" onClick={handleWhatsAppShare} className="btn btn-primary w-full">
              <MessageCircle className="size-5" aria-hidden />
              Share on WhatsApp
            </button>
            <button type="button" onClick={handleCopyLink} className="btn btn-outline w-full">
              {linkCopied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
              {linkCopied ? 'Link copied' : 'Copy link'}
            </button>
            <Link href={`/item/${postedItem.short_code || postedItem.id}`} className="btn btn-quiet w-full">View listing</Link>
          </div>
        </Dialog>
      )}
    </div>
  );
}
