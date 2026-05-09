import React, { useState, useEffect } from 'react';
import {
  Briefcase, User, Mail, Phone,
  MapPin, Landmark, DollarSign, Upload,
  CheckCircle, Globe, Wallet, Image as ImageIcon,
  Save, X, Activity, Shield
} from 'lucide-react';
import { storage } from '../../utils/storage';
import { useAppContext } from '../../context/AppContext';

const MyBusiness = () => {
  const { refreshBusiness, updateBusiness, syncStatus } = useAppContext();
  const [formData, setFormData] = useState({
    name: '',
    owner_name: '',
    email: '',
    phone: '',
    address: '',
    bank_name: '',
    bank_holder: '',
    bank_acc: '',
    bank_ifsc: '',
    bank_upi: '',
    logo_url: '',
  });

  const [logoPreview, setLogoPreview] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const biz = storage.get('BUSINESS');
    if (biz && Object.keys(biz).length > 0) {
      setFormData(biz);
      if (biz.logo_url) setLogoPreview(biz.logo_url);
    }
  }, []);

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
        setFormData(prev => ({ ...prev, logo_url: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateBusiness(formData);
      alert('Business profile updated & cloud synced!');
    } catch (e) {
      console.error(e);
      alert('Update failed!');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-primary flex items-center gap-2">
            <Briefcase className="text-indigo-600" /> My Business
          </h1>
          <p className="text-xs font-bold text-muted uppercase tracking-widest mt-1">Configure your professional identity</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Settings */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-indigo-500 uppercase tracking-widest">Profile Identity</h4>
            <div className="w-16 h-16 bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-center overflow-hidden shadow-sm">
              {logoPreview ? (
                <img src={logoPreview} className="w-full h-full object-contain" alt="Logo" />
              ) : (
                <ImageIcon className="text-muted" size={24} />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-full">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest block mb-1">Business Logo</label>
              <div className="relative group">
                <input
                  type="file" accept="image/*"
                  onChange={handleLogoUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                />
                <div className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-500 flex items-center gap-2 group-hover:bg-slate-50 dark:group-hover:bg-slate-700 transition-colors shadow-inner">
                  <Upload size={16} /> {logoPreview ? 'Change Logo' : 'Upload Business Logo'}
                </div>
              </div>
            </div>

            <div className="col-span-full">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest block mb-1">Business Name</label>
              <input
                type="text" required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-black text-indigo-600 dark:text-indigo-400 shadow-inner outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all uppercase tracking-tight"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">Owner Name</label>
              <input
                type="text"
                value={formData.owner_name}
                onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-bold shadow-inner"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-bold shadow-inner"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">Phone Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm text-primary font-bold shadow-inner"
              />
            </div>

            <div className="col-span-full">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">Business Address</label>
              <textarea
                rows="2"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-bold shadow-inner"
              ></textarea>
            </div>
          </div>
        </div>

        {/* Finance Context */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col gap-6">
          <h4 className="text-xs font-black text-indigo-500 uppercase tracking-widest">Banking & Payments</h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-full">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest block mb-1">Bank Name</label>
              <div className="relative">
                <Landmark className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                <input
                  type="text"
                  value={formData.bank_name}
                  onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-bold text-indigo-600 dark:text-indigo-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">Account Holder</label>
              <input
                type="text"
                value={formData.bank_holder}
                onChange={(e) => setFormData({ ...formData, bank_holder: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-bold shadow-inner"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">Account Number</label>
              <input
                type="text"
                value={formData.bank_acc}
                onChange={(e) => setFormData({ ...formData, bank_acc: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-mono font-bold shadow-inner"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">IFSC Code</label>
              <input
                type="text"
                value={formData.bank_ifsc}
                onChange={(e) => setFormData({ ...formData, bank_ifsc: e.target.value })}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-mono font-bold shadow-inner"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted uppercase tracking-widest">UPI ID (VPA)</label>
              <div className="relative">
                <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                <input
                  type="text"
                  value={formData.bank_upi}
                  onChange={(e) => setFormData({ ...formData, bank_upi: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl text-sm font-bold text-indigo-600 dark:text-indigo-400 shadow-inner"
                  placeholder="name@bankupi"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-4 overflow-hidden">
            <button
              type="submit"
              disabled={isSaving}
              className={`px-10 py-3 rounded-xl font-black text-sm uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 ${isSaving ? 'bg-slate-100 text-slate-400' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-100 dark:shadow-none'}`}
            >
              {isSaving ? <Activity className="animate-spin" size={18} /> : <Save size={18} />}
              {isSaving ? 'Syncing...' : 'Update Profile'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default MyBusiness;
