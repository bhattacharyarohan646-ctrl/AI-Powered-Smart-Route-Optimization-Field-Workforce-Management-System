import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  Camera,
  CheckCircle2,
  X,
  FileText,
  PenTool,
  Package,
  UserCheck,
  Image as ImageIcon,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Card, { CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import SignaturePad from '../../components/common/SignaturePad';
import { useToast } from '../../context/ToastContext';
import { useDriverTasks } from '../../hooks/query';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../firebase/storageService';
import { isFirebaseConfigured } from '../../firebase/config';
import { completeDeliveryTask } from '../../services/deliveryService';

/**
 * Enterprise Proof of Delivery (POD) Module
 * Supports Photo Capture/Upload, Live Canvas Digital Signature,
 * Delivery Selection, Recipient Verification, and Cloud Sync.
 */
export default function UploadProof() {
  const toast = useToast();
  const { user } = useAuth();
  const { data: tasks, refetch: refetchTasks } = useDriverTasks();

  const fileInputRef = useRef(null);
  const [selectedTask, setSelectedTask] = useState(tasks?.[0]?.id || 'tsk_001');
  const [recipientName, setRecipientName] = useState('');
  const [notes, setNotes] = useState('');

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [signatureData, setSignatureData] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [recentUploads, setRecentUploads] = useState([
    { id: 'pod_1', customer: 'Priya Nair', time: '10:45 AM', type: 'Photo & Signature', verified: true },
    { id: 'pod_2', customer: 'Rahul Verma', time: '12:15 PM', type: 'Signature', verified: true },
    { id: 'pod_3', customer: 'Kavya Iyer', time: '02:30 PM', type: 'Photo & Signature', verified: true },
  ]);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image file size must be under 10MB');
        return;
      }
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onload = (event) => setPhotoPreview(event.target.result);
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSignatureSave = ({ blob, dataUrl }) => {
    setSignatureData({ blob, dataUrl });
  };

  const handleSignatureClear = () => {
    setSignatureData(null);
  };

  const handleSubmitProof = async () => {
    if (!photoFile && !signatureData) {
      toast.error('Please provide a photo or digital signature as proof');
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    const taskObj = tasks?.find((t) => t.id === selectedTask) || { customer: 'Customer' };
    const driverId = user?.uid || user?.id || 'drv_001';
    const deliveryId = selectedTask || `del_${Date.now()}`;

    try {
      let photoUrl = null;
      let signatureUrl = null;

      if (isFirebaseConfigured) {
        if (photoFile) {
          photoUrl = await storageService.uploadByKind(
            photoFile,
            'proof',
            { driverId, deliveryId },
            (p) => setUploadProgress(Math.min(50, Math.round(p * 0.5)))
          );
        }
        if (signatureData?.blob) {
          const sigFile = new File([signatureData.blob], `sig_${Date.now()}.png`, { type: 'image/png' });
          signatureUrl = await storageService.uploadByKind(
            sigFile,
            'signature',
            { driverId, deliveryId },
            (p) => setUploadProgress(50 + Math.min(50, Math.round(p * 0.5)))
          );
        }
      } else {
        // Mock simulation progress
        for (let i = 20; i <= 100; i += 20) {
          await new Promise((r) => setTimeout(r, 150));
          setUploadProgress(i);
        }
        photoUrl = photoPreview;
        signatureUrl = signatureData?.dataUrl;
      }

      const newPod = {
        id: `pod_${Date.now()}`,
        customer: taskObj.customer || recipientName || 'Verified Customer',
        time: 'Just now',
        type: photoUrl && signatureUrl ? 'Photo & Signature' : photoUrl ? 'Photo' : 'Signature',
        verified: true,
        photoUrl,
        signatureUrl,
        recipientName: recipientName || taskObj.customer,
        notes,
      };

      await completeDeliveryTask(selectedTask, newPod);
      await refetchTasks?.();

      setRecentUploads((prev) => [newPod, ...prev]);
      toast.success('Proof of delivery submitted and verified successfully!');

      // Reset form
      removePhoto();
      setSignatureData(null);
      setRecipientName('');
      setNotes('');
    } catch (err) {
      toast.error(err?.message || 'Failed to upload proof of delivery');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Proof of Delivery"
        subtitle="Capture photos, verify recipient signatures, and confirm fulfillment"
        actions={<Badge color="primary"><Camera size={14} /> Digital POD</Badge>}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Form & Photos */}
        <div className="space-y-6 lg:col-span-2">
          {/* Step 1: Select Delivery */}
          <Card>
            <CardHeader
              title="1. Select Delivery & Recipient"
              subtitle="Choose the task being completed"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Active Stop / Order</label>
                <select
                  value={selectedTask}
                  onChange={(e) => setSelectedTask(e.target.value)}
                  className="input"
                >
                  {(tasks || [
                    { id: 'tsk_001', customer: 'Priya Nair - 100 Feet Rd', address: 'Indiranagar' },
                    { id: 'tsk_002', customer: 'Rahul Verma - MG Rd', address: 'Central' },
                    { id: 'tsk_003', customer: 'Kavya Iyer - Koramangala', address: '5th Block' },
                  ]).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.customer || t.name} ({t.address})
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Recipient Name (Optional)"
                placeholder="e.g. Self, Security, Family member"
                icon={UserCheck}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
            </div>
          </Card>

          {/* Step 2: Photo Capture */}
          <Card>
            <CardHeader
              title="2. Package Photo"
              subtitle="Capture package at delivery doorstep or location"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            {!photoPreview ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 py-10 transition-colors hover:border-primary hover:bg-primary/5 dark:border-white/10"
              >
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Camera size={26} />
                </div>
                <p className="font-medium text-slate-800 dark:text-white">
                  Take Photo or Upload Image
                </p>
                <p className="mt-1 text-xs text-slate-400">JPEG, PNG up to 10MB</p>
              </button>
            ) : (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/5">
                  <img
                    src={photoPreview}
                    alt="Proof preview"
                    className="max-h-64 w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute right-3 top-3 rounded-full bg-slate-900/70 p-1.5 text-white backdrop-blur transition-colors hover:bg-danger"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {photoFile ? `${photoFile.name} (${(photoFile.size / 1024).toFixed(0)} KB)` : 'Photo ready'}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Upload}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace Photo
                  </Button>
                </div>
              </motion.div>
            )}
          </Card>

          {/* Step 3: Digital Signature */}
          <Card>
            <CardHeader
              title="3. Digital Signature"
              subtitle="Recipient signs on screen"
            />
            <SignaturePad
              onSave={handleSignatureSave}
              onClear={handleSignatureClear}
              height={180}
            />
          </Card>

          {/* Action Submission */}
          <Card className="bg-gradient-primary/5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="font-display font-semibold text-slate-900 dark:text-white">
                  Ready to Complete Delivery?
                </h4>
                <p className="text-xs text-slate-400">
                  Submitting will mark the order as delivered and notify the customer.
                </p>
              </div>
              <Button
                size="lg"
                loading={uploading}
                onClick={handleSubmitProof}
                icon={CheckCircle2}
                disabled={!photoPreview && !signatureData}
              >
                {uploading ? `Uploading ${uploadProgress}%` : 'Submit Proof'}
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Column: Guidelines & Recent Proofs */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="POD Guidelines" subtitle="Enterprise verification standards" />
            <div className="space-y-3.5">
              {[
                'Ensure doorstep / unit number is visible in photo',
                'Avoid blurry images or bad lighting',
                'Recipient signature must be legible',
                'Upload immediately upon package handover',
                'All uploads are timestamped and GPS-tagged',
              ].map((tip, i) => (
                <div key={i} className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                    <CheckCircle2 size={12} />
                  </span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent Deliveries" subtitle="Verified today" />
            <div className="space-y-3">
              {recentUploads.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-white/5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10 text-success">
                      <CheckCircle2 size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-white">
                        {u.customer}
                      </p>
                      <p className="text-xs text-slate-400">
                        {u.type} · {u.time}
                      </p>
                    </div>
                  </div>
                  <Badge color="success">Verified</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
