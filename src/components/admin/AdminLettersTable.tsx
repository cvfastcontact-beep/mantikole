'use client';

import React, { useState, useEffect } from 'react';
import { Printer, Search, CheckCircle, Clock, XCircle, Trash2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AdminLetterPrintModal from './AdminLetterPrintModal';
import ConfirmDialog from '../ui/ConfirmDialog';

type ActionTargetStatus = 'PROCESSED' | 'COMPLETED' | 'REJECTED';

interface ActionModalState {
  request: any;
  targetStatus: ActionTargetStatus;
  notes: string;
}

interface AdminLettersTableProps {
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  filteredRequests: any[];
  handleUpdateLetterStatus: (id: string, newStatus: string, notes: string) => Promise<boolean>;
  handleDeleteLetterRequest: (id: string) => Promise<boolean>;
}

const STATUS_ACTION_META: Record<
  ActionTargetStatus,
  { title: string; badgeText: string; badgeClass: string; buttonClass: string; buttonLabel: string }
> = {
  PROCESSED: {
    title: 'Proses Permohonan Surat',
    badgeText: 'PROCESSED',
    badgeClass: 'bg-neutral-200 text-neutral-900',
    buttonClass: 'bg-neutral-900 hover:bg-neutral-800 text-white',
    buttonLabel: 'Simpan & Proses',
  },
  COMPLETED: {
    title: 'Setujui & Selesaikan Surat',
    badgeText: 'COMPLETED',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    buttonLabel: 'Setujui Permohonan',
  },
  REJECTED: {
    title: 'Tolak Permohonan Surat',
    badgeText: 'REJECTED',
    badgeClass: 'bg-rose-100 text-rose-800',
    buttonClass: 'bg-rose-600 hover:bg-rose-700 text-white',
    buttonLabel: 'Tolak Permohonan',
  },
};

export default function AdminLettersTable({
  statusFilter,
  setStatusFilter,
  filteredRequests,
  handleUpdateLetterStatus,
  handleDeleteLetterRequest,
}: AdminLettersTableProps) {
  const [selectedLetterForPrint, setSelectedLetterForPrint] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionModal, setActionModal] = useState<ActionModalState | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && actionModal && !isSubmittingAction) {
        setActionModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actionModal, isSubmittingAction]);

  const openActionModal = (req: any, targetStatus: ActionTargetStatus) => {
    const defaultNote =
      targetStatus === 'PROCESSED'
        ? req.admin_notes || 'Berkas permohonan sedang dalam tahap verifikasi perangkat desa.'
        : targetStatus === 'COMPLETED'
        ? 'Surat telah selesai diverifikasi dan siap diunduh/diambil di Kantor Desa Mantikole.'
        : 'Syarat berkas / NIK belum lengkap atau tidak sesuai.';

    setActionModal({
      request: req,
      targetStatus,
      notes: defaultNote,
    });
  };

  const submitActionModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal || isSubmittingAction) return;

    setIsSubmittingAction(true);
    try {
      const ok = await handleUpdateLetterStatus(
        actionModal.request.id,
        actionModal.targetStatus,
        actionModal.notes.trim()
      );
      if (ok) {
        setActionModal(null);
      }
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTargetId) return;
    await handleDeleteLetterRequest(deleteTargetId);
    setDeleteTargetId(null);
  };

  const q = searchQuery.toLowerCase();
  const displayedRequests = filteredRequests.filter(
    (r) =>
      r.ticket_number?.toLowerCase().includes(q) ||
      r.applicant_name?.toLowerCase().includes(q) ||
      r.applicant_nik?.includes(searchQuery) ||
      r.letter_type_code?.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      {/* Modal Cetak Surat */}
      {selectedLetterForPrint && (
        <AdminLetterPrintModal
          letter={selectedLetterForPrint}
          onClose={() => setSelectedLetterForPrint(null)}
        />
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold uppercase text-neutral-500">Filter Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-neutral-200 text-neutral-900 text-xs font-bold px-4 py-2 rounded-xl focus:outline-none focus:border-neutral-900"
          >
            <option value="">Semua Status</option>
            <option value="PENDING">PENDING (Menunggu)</option>
            <option value="PROCESSED">PROCESSED (Diproses)</option>
            <option value="COMPLETED">COMPLETED (Selesai)</option>
            <option value="REJECTED">REJECTED (Ditolak)</option>
          </select>
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari Resi / Nama / NIK..."
            className="pl-8 pr-3 py-2 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:border-neutral-900 w-full sm:w-64"
          />
        </div>
      </div>

      {/* Letter Requests Table */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 overflow-x-auto shadow-2xs print:hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-900 text-white uppercase text-[10px] font-bold tracking-wider">
            <tr>
              <th className="p-4 rounded-l-xl">Nomor Resi</th>
              <th className="p-4">Pemohon & NIK</th>
              <th className="p-4">Jenis Surat</th>
              <th className="p-4">Status</th>
              <th className="p-4">Catatan Admin</th>
              <th className="p-4 rounded-r-xl text-right">Aksi & Dokumen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 font-normal">
            {displayedRequests.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 text-neutral-400 text-xs">
                  Tidak ada data permohonan surat yang ditemukan.
                </td>
              </tr>
            ) : (
              displayedRequests.map((req) => (
                <tr key={req.id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="p-4 font-mono font-bold text-neutral-900">{req.ticket_number}</td>
                  <td className="p-4 space-y-0.5">
                    <span className="font-bold text-neutral-900 block">{req.applicant_name}</span>
                    <span className="font-mono text-neutral-500 text-[11px]">NIK: {req.applicant_nik}</span>
                    <span className="text-neutral-400 text-[10px] block">HP: {req.applicant_phone}</span>
                  </td>
                  <td className="p-4 font-bold text-neutral-800">{req.letter_type_code}</td>
                  <td className="p-4">
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        req.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-800'
                          : req.status === 'COMPLETED'
                          ? 'bg-neutral-900 text-white'
                          : req.status === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-neutral-200 text-neutral-900'
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="p-4 max-w-xs text-neutral-600 line-clamp-2">{req.admin_notes || '-'}</td>
                  <td className="p-4 space-x-1.5 whitespace-nowrap text-right">
                    {/* Tombol Cetak Dokumen PDF */}
                    <button
                      onClick={() => setSelectedLetterForPrint(req)}
                      className="bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shadow-2xs transition-colors inline-flex items-center space-x-1 cursor-pointer"
                      title="Pratinjau & Cetak Dokumen Resmi"
                    >
                      <Printer size={12} />
                      <span>Cetak Surat</span>
                    </button>

                    <button
                      onClick={() => openActionModal(req, 'PROCESSED')}
                      className="bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-neutral-200 inline-flex items-center space-x-1 cursor-pointer"
                      title="Tandai Sedang Diproses"
                    >
                      <Clock size={11} />
                      <span>Proses</span>
                    </button>

                    <button
                      onClick={() => openActionModal(req, 'COMPLETED')}
                      className="bg-emerald-600 text-white hover:bg-emerald-700 text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-2xs inline-flex items-center space-x-1 cursor-pointer"
                      title="Setujui Permohonan"
                    >
                      <CheckCircle size={11} />
                      <span>Setujui</span>
                    </button>

                    <button
                      onClick={() => openActionModal(req, 'REJECTED')}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-rose-200 inline-flex items-center space-x-1 cursor-pointer"
                      title="Tolak Permohonan"
                    >
                      <XCircle size={11} />
                      <span>Tolak</span>
                    </button>

                    <button
                      onClick={() => setDeleteTargetId(req.id)}
                      className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 inline-flex items-center transition-colors cursor-pointer align-middle"
                      title="Hapus Data Pengajuan"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Custom Status Action Modal (Replaces native window.prompt) */}
      <AnimatePresence>
        {actionModal && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 print:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isSubmittingAction && setActionModal(null)}
              className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs cursor-pointer"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="relative bg-white border border-neutral-200/80 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 z-10 overflow-hidden"
            >
              <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                        STATUS_ACTION_META[actionModal.targetStatus].badgeClass
                      }`}
                    >
                      {STATUS_ACTION_META[actionModal.targetStatus].badgeText}
                    </span>
                    <span className="font-mono text-xs font-bold text-neutral-500">
                      {actionModal.request.ticket_number}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-base text-neutral-900">
                    {STATUS_ACTION_META[actionModal.targetStatus].title}
                  </h3>
                </div>

                <button
                  type="button"
                  disabled={isSubmittingAction}
                  onClick={() => setActionModal(null)}
                  className="text-neutral-400 hover:text-neutral-900 p-1 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="bg-neutral-50 border border-neutral-200/80 rounded-2xl p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-neutral-400 block">Pemohon</span>
                  <span className="font-bold text-neutral-900">{actionModal.request.applicant_name}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-neutral-400 block">Jenis Surat</span>
                  <span className="font-bold text-neutral-900">{actionModal.request.letter_type_code}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold uppercase text-neutral-400 block">NIK</span>
                  <span className="font-mono font-semibold text-neutral-700">{actionModal.request.applicant_nik}</span>
                </div>
              </div>

              <form onSubmit={submitActionModal} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 block">
                    Catatan Verifikasi Perangkat Desa
                  </label>
                  <textarea
                    rows={3}
                    value={actionModal.notes}
                    onChange={(e) => setActionModal({ ...actionModal, notes: e.target.value })}
                    placeholder="Tuliskan catatan status untuk pemohon..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900 font-normal"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2.5 pt-2">
                  <button
                    type="button"
                    disabled={isSubmittingAction}
                    onClick={() => setActionModal(null)}
                    className="px-4 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingAction}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer disabled:opacity-50 ${
                      STATUS_ACTION_META[actionModal.targetStatus].buttonClass
                    }`}
                  >
                    {isSubmittingAction
                      ? 'Menyimpan...'
                      : STATUS_ACTION_META[actionModal.targetStatus].buttonLabel}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog for Delete */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        title="Hapus Data Permohonan Surat?"
        message="Apakah Anda yakin ingin menghapus data pengajuan surat ini secara permanen? Tindakan ini tidak dapat dibatalkan."
        confirmText="Ya, Hapus"
        cancelText="Batal"
        isDestructive={true}
        onConfirm={executeDelete}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
}
