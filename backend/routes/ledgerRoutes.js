const express = require('express');
const router = express.Router();
const { Store } = require('../models/store');
const { protect } = require('../middleware/authMiddleware');

// Get expenses for group
router.get('/:groupId', protect, (req, res) => {
  const group = Store.getGroupById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found' });

  const expenses = group.expenses || [];
  const ridersCount = group.riders.length || 1;
  const totalSpentINR = expenses.reduce((acc, curr) => acc + (curr.amountINR || 0), 0);
  const yourShareINR = totalSpentINR / ridersCount;

  res.json({
    success: true,
    expenses,
    metrics: {
      totalSpentINR: parseFloat(totalSpentINR.toFixed(2)),
      yourShareINR: parseFloat(yourShareINR.toFixed(2)),
      receiptsCount: expenses.length,
      currency: 'INR',
    },
  });
});

// Add New Bill to group (INR with rider deselection)
router.post('/:groupId/bills', protect, (req, res) => {
  try {
    const { title, amount, category, selectedRiderIds } = req.body;
    if (!title || !amount) {
      return res.status(400).json({ message: 'Title and amount in INR (₹) are required' });
    }

    const newExpense = Store.addExpense(
      req.params.groupId,
      { title, amount, category, selectedRiderIds },
      req.user
    );
    res.status(201).json({
      success: true,
      message: `Expense of ₹${newExpense.amountINR} INR added successfully`,
      expense: newExpense,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete Bill from group
router.delete('/:groupId/bills/:billId', protect, (req, res) => {
  try {
    const result = Store.deleteExpense(req.params.groupId, req.params.billId, req.user.email);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Export CSV Ledger in INR
router.get('/:groupId/export-csv', protect, (req, res) => {
  const group = Store.getGroupById(req.params.groupId);
  if (!group) return res.status(404).json({ message: 'Group not found' });

  let csv = 'ID,Expense Title,Amount (INR),Paid By,Split Count,Per Person Share (INR),Date\n';
  (group.expenses || []).forEach((item) => {
    csv += `"${item.id}","${item.title}",${item.amountINR},"${item.paidBy}",${item.splitCount},${item.sharePerPersonINR},"${item.date}"\n`;
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${group.title.replace(/\s+/g, '_')}_ledger_inr.csv"`);
  res.status(200).send(csv);
});

module.exports = router;
