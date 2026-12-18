import React, { useState } from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const SplitLedgerPage = () => {
  const { expenses, ledgerMetrics, settlements, setIsAddBillOpen, settleBalance, exportCSV, convoy } = useConvoy();
  const [filter, setFilter] = useState('All');

  const filteredExpenses =
    filter === 'All' ? expenses : expenses.filter((e) => e.category === filter);

  const ridersCount = convoy?.riders?.length || 8;

  return (
    <div class="flex flex-col w-full max-w-[1440px] mx-auto px-4 md:px-gutter-lg py-space-md space-y-space-md pb-24">
      
      {/* Net Position Hero Card */}
      <div class="relative w-full rounded-2xl bg-surface-container-lowest p-6 md:p-space-lg shadow-sm overflow-hidden border border-outline-variant/30">
        <div class="absolute -right-6 -bottom-6 w-44 h-44 rounded-full bg-primary-fixed/30 pointer-events-none blur-2xl"></div>

        <div class="flex items-start justify-between relative z-10">
          <div class="flex flex-col">
            <span class="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
              Your Expedition Balance
            </span>
            <div class="flex items-baseline gap-space-xs mt-1">
              <span class="font-headline-xl text-[36px] text-primary tracking-tight font-bold">
                +${ledgerMetrics.netPosition.toFixed(2)}
              </span>
            </div>
            <span class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              Net balance across {ridersCount} convoy riders
            </span>
          </div>

          <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-md text-label-md font-bold shadow-xs">
            <span class="material-symbols-outlined text-[18px]">arrow_downward_alt</span>
            <span>To Receive</span>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-space-sm mt-space-lg pt-space-md bg-surface-container-low rounded-xl p-space-md border border-outline-variant/20">
          <div class="flex flex-col">
            <span class="font-label-sm text-label-sm text-on-surface-variant font-medium">Convoy Total</span>
            <span class="font-mono-data text-headline-sm font-bold text-on-surface mt-0.5">
              ${ledgerMetrics.totalSpent.toFixed(2)}
            </span>
            <span class="font-body-sm text-[12px] text-outline">{expenses.length} verified receipts</span>
          </div>
          <div class="flex flex-col">
            <span class="font-label-sm text-label-sm text-on-surface-variant font-medium">Your Total Share</span>
            <span class="font-mono-data text-headline-sm font-bold text-on-surface mt-0.5">
              ${(ledgerMetrics.totalSpent / ridersCount).toFixed(2)}
            </span>
            <span class="font-body-sm text-[12px] text-primary font-medium">Auto-equalized</span>
          </div>
          <div class="hidden sm:flex flex-col">
            <span class="font-label-sm text-label-sm text-on-surface-variant font-medium">Split Engine</span>
            <span class="font-mono-data text-headline-sm font-bold text-secondary mt-0.5">
              MongoDB Sync
            </span>
            <span class="font-body-sm text-[12px] text-on-surface-variant">Continuous ledger</span>
          </div>
        </div>
      </div>

      {/* Primary Tactile CTA: Big Hit Target */}
      <button
        onClick={() => setIsAddBillOpen(true)}
        class="w-full h-14 rounded-xl bg-primary hover:bg-primary-container text-on-primary flex items-center justify-center gap-space-sm font-headline-sm text-headline-sm shadow-md active:scale-[0.99] transition-all select-none font-bold"
      >
        <span class="material-symbols-outlined text-[24px]">add_circle</span>
        <span>Add New Bill</span>
        <span class="font-mono-data text-mono-data bg-white/20 text-white px-2.5 py-0.5 rounded-full ml-1 text-[12px]">
          Quick Split
        </span>
      </button>

      {/* Settlement Highlight Card */}
      {settlements.map((settle) => (
        <div
          key={settle.id}
          class="w-full rounded-xl bg-secondary-fixed/30 p-space-md flex flex-col gap-space-sm border border-secondary/20 shadow-xs"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-space-xs text-on-secondary-fixed-variant font-label-md text-label-md font-bold">
              <span class="material-symbols-outlined text-[18px]">bolt</span>
              <span>Instant Reimbursement</span>
            </div>
            <span class={`font-mono-data text-mono-data font-bold ${settle.status === 'settled' ? 'text-primary' : 'text-secondary'}`}>
              {settle.status === 'settled' ? 'Settled' : 'Pending'}
            </span>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
            <div class="flex items-center gap-space-sm min-w-0">
              <div class="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-bold text-label-md flex-shrink-0">
                DM
              </div>
              <div class="flex flex-col min-w-0">
                <span class="font-headline-sm text-label-md font-bold text-on-surface truncate">
                  {settle.from} owes you
                </span>
                <span class="font-body-sm text-body-sm text-on-surface-variant">
                  {settle.reason} · ${settle.amount.toFixed(2)}
                </span>
              </div>
            </div>

            {settle.status !== 'settled' && (
              <button
                onClick={() => settleBalance(settle.id)}
                class="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md font-semibold active:scale-95 transition-transform shadow-sm flex-shrink-0"
              >
                Settle Up
              </button>
            )}
          </div>
        </div>
      ))}

      {/* Filter / Segment Bar */}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-space-xs">
        <div class="flex items-center gap-space-xs">
          <span class="font-headline-sm text-headline-sm text-on-surface font-bold">
            Recent Convoy Logs
          </span>
          <span class="w-2 h-2 rounded-full bg-primary"></span>
        </div>

        <div class="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
          {['All', 'Lodging', 'Fuel', 'Food', 'Camp'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              class={`px-3 py-1 rounded-full text-label-sm font-semibold transition-colors ${
                filter === cat
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            onClick={exportCSV}
            class="px-3 py-1 rounded-full bg-surface-container-high hover:bg-surface-container-highest text-primary font-semibold text-label-sm flex items-center gap-1 ml-2"
          >
            <span class="material-symbols-outlined text-[14px]">download</span>
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Receipts List */}
      <div class="space-y-space-xs">
        {filteredExpenses.map((exp) => (
          <div
            key={exp.id}
            class="p-space-md rounded-xl bg-surface-container-lowest border border-outline-variant/30 flex items-center justify-between shadow-xs hover:border-primary/40 transition-colors"
          >
            <div class="flex items-center gap-space-md">
              <div class="w-11 h-11 rounded-xl bg-surface-container text-primary flex items-center justify-center">
                <span class="material-symbols-outlined text-[24px]">{exp.icon || 'receipt'}</span>
              </div>
              <div>
                <h4 class="font-headline-sm text-label-md font-bold text-on-surface">{exp.title}</h4>
                <div class="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant mt-0.5">
                  <span class="font-medium text-on-surface">Paid by {exp.paidBy}</span>
                  <span>•</span>
                  <span class="font-mono-data text-[12px]">Split {exp.splitCount} ways</span>
                  <span>•</span>
                  <span class="text-[12px]">{exp.date}</span>
                </div>
              </div>
            </div>

            <div class="text-right">
              <span class="font-headline-sm text-headline-sm font-bold text-on-surface font-mono-data block">
                ${exp.amount.toFixed(2)}
              </span>
              <span class="font-mono-data text-label-sm text-on-surface-variant">
                Your share: ${exp.yourShare.toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
