import React, { useState, useEffect } from 'react';
import { useConvoy } from '../context/ConvoyContext';

export const AddBillModal = () => {
  const { isAddBillOpen, setIsAddBillOpen, addExpense, activeGroup, showNotification } = useConvoy();

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Fuel');
  // Selected rider IDs for custom split (rider deselection feature!)
  const [selectedRiderIds, setSelectedRiderIds] = useState([]);

  const riders = activeGroup?.riders || [];

  // When modal opens or group changes, initialize all riders as selected by default
  useEffect(() => {
    if (activeGroup?.riders) {
      setSelectedRiderIds(activeGroup.riders.map((r) => r.id || r.userId));
    }
  }, [activeGroup, isAddBillOpen]);

  if (!isAddBillOpen || !activeGroup) return null;

  const toggleRiderSelection = (riderId) => {
    if (selectedRiderIds.includes(riderId)) {
      // Don't allow deselecting everyone (at least 1 must remain)
      if (selectedRiderIds.length <= 1) return;
      setSelectedRiderIds(selectedRiderIds.filter((id) => id !== riderId));
    } else {
      setSelectedRiderIds([...selectedRiderIds, riderId]);
    }
  };

  const selectAllRiders = () => {
    setSelectedRiderIds(riders.map((r) => r.id || r.userId));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim()) {
      showNotification('Please enter an expense title.', 'warning');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showNotification('Please enter a valid expense amount greater than ₹0.', 'warning');
      return;
    }

    addExpense({
      title: title.trim(),
      amount: numericAmount,
      category,
      selectedRiderIds,
    });

    setTitle('');
    setAmount('');
  };

  const selectedCount = selectedRiderIds.length;
  const amountNum = parseFloat(amount) || 0;
  const perPersonShare = selectedCount > 0 ? (amountNum / selectedCount).toFixed(2) : '0.00';
  const excludedCount = riders.length - selectedCount;

  return (
    <div class="fixed inset-0 bg-inverse-surface/40 backdrop-blur-sm z-50 flex items-center justify-center p-gutter animate-fadeIn">
      <div class="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 md:p-8 shadow-2xl relative border border-outline-variant/30 max-h-[92vh] overflow-y-auto">
        <div class="flex items-center justify-between pb-3 border-b border-outline-variant/30">
          <div class="flex items-center gap-2">
            <div class="w-9 h-9 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center">
              <span class="material-symbols-outlined text-[20px]">receipt_long</span>
            </div>
            <h3 class="font-headline-md text-headline-md font-bold text-on-surface">Record Expedition Expense</h3>
          </div>
          <button
            onClick={() => setIsAddBillOpen(false)}
            class="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
          >
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} class="mt-4 space-y-4">
          <div>
            <label class="font-label-sm text-label-sm text-on-surface font-semibold block mb-1">
              Expense Description
            </label>
            <input
              class="w-full px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
              placeholder="e.g. Highway Fuel / Dhaba Lunch / Hotel Room"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              type="text"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="font-label-sm text-label-sm text-on-surface font-semibold block mb-1">
                Amount in INR (₹)
              </label>
              <div class="relative flex items-center">
                <span class="absolute left-3 text-on-surface-variant font-bold text-[18px]">
                  ₹
                </span>
                <input
                  class="w-full pl-8 pr-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 font-mono-data text-mono-data text-on-surface outline-none focus:ring-2 focus:ring-primary font-bold text-[16px]"
                  placeholder="0.00"
                  required
                  step="0.01"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  type="number"
                />
              </div>
            </div>

            <div>
              <label class="font-label-sm text-label-sm text-on-surface font-semibold block mb-1">
                Category
              </label>
              <select
                class="w-full px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-body-md outline-none focus:ring-2 focus:ring-primary"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Fuel">Fuel &amp; Petrol</option>
                <option value="Food">Meals &amp; Snacks</option>
                <option value="Stay">Stay &amp; Room</option>
                <option value="Tolls">Tolls &amp; Permits</option>
                <option value="Repairs">Repairs &amp; Spares</option>
                <option value="General">Other / General</option>
              </select>
            </div>
          </div>

          {/* RIDER DESELECTION FEATURE: Select or Deselect specific riders */}
          <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
            <div class="flex items-center justify-between mb-2.5">
              <div class="flex flex-col">
                <span class="font-label-sm text-label-sm font-bold text-on-surface">
                  Riders Involved in Split
                </span>
                <span class="text-[11px] text-on-surface-variant">
                  Uncheck any rider who was not involved in this expense:
                </span>
              </div>
              <button
                type="button"
                onClick={selectAllRiders}
                class="text-[12px] text-primary font-bold hover:underline"
              >
                Select All
              </button>
            </div>

            {/* List of riders with interactive checkboxes */}
            <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
              {riders.map((r) => {
                const riderId = r.id || r.userId;
                const isSelected = selectedRiderIds.includes(riderId);
                return (
                  <label
                    key={riderId}
                    class={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors border ${
                      isSelected
                        ? 'bg-surface-container-lowest border-primary/30 shadow-xs'
                        : 'bg-surface-container/50 border-transparent opacity-60'
                    }`}
                  >
                    <div class="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRiderSelection(riderId)}
                        class="w-4 h-4 accent-primary rounded cursor-pointer"
                      />
                      <img
                        src={r.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(r.name)}`}
                        alt={r.name}
                        class="w-7 h-7 rounded-full object-cover"
                      />
                      <div class="flex flex-col min-w-0">
                        <span class="font-headline-sm text-[13px] font-bold text-on-surface truncate">
                          {r.name}
                        </span>
                        <span class="text-[10px] text-on-surface-variant truncate font-mono-data">
                          {r.phone}
                        </span>
                      </div>
                    </div>

                    <span
                      class={`text-[11px] font-mono-data font-bold px-2 py-0.5 rounded ${
                        isSelected
                          ? 'bg-primary/10 text-primary'
                          : 'bg-error-container/40 text-error'
                      }`}
                    >
                      {isSelected ? 'INCLUDED' : 'EXCLUDED'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Real-time Split Calculation Feedback */}
          <div class="p-3.5 rounded-xl bg-primary-fixed/25 border border-primary/20 flex flex-col gap-1">
            <div class="flex items-center justify-between">
              <span class="text-[13px] text-on-surface font-semibold">
                Split across {selectedCount} of {riders.length} {riders.length === 1 ? 'rider' : 'riders'}:
              </span>
              <span class="font-mono-data font-bold text-primary text-[17px]">
                ₹{perPersonShare} / person
              </span>
            </div>
            {excludedCount > 0 && (
              <span class="text-[11px] text-on-surface-variant font-medium">
                ({excludedCount} {excludedCount === 1 ? 'rider' : 'riders'} excluded from this payment)
              </span>
            )}
          </div>

          <div class="pt-3 border-t border-outline-variant/30 flex justify-end gap-3">
            <button
              class="px-4 py-2 rounded-xl hover:bg-surface-container text-on-surface font-label-md text-label-sm transition-colors"
              onClick={() => setIsAddBillOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              class="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-sm font-bold transition-all shadow-xs active:scale-95 flex items-center gap-1.5"
              type="submit"
            >
              <span class="material-symbols-outlined text-[18px]">check</span>
              <span>Save &amp; Split (₹)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
