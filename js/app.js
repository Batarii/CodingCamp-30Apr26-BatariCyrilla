// DOM Elements
const transactionForm = document.getElementById('transactionForm');
const itemNameInput = document.getElementById('itemName');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const transactionsList = document.getElementById('transactionsList');
const totalBalanceEl = document.getElementById('totalBalance');
const limitInput = document.getElementById('spendingLimit');
const limitBadge = document.getElementById('limitBadge');
const themeToggle = document.getElementById('themeToggle');

let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let spendingChart = null;

let sortState = JSON.parse(localStorage.getItem('sortState')) || { key: 'date', dir: 'desc' };

let spendingLimit = parseFloat(localStorage.getItem('spendingLimit')) || 0;

let isDark = localStorage.getItem('theme') === 'dark';

const categoryIcons = { Food: '🍜', Transport: '🚗', Fun: '🛒' };

document.addEventListener('DOMContentLoaded', () => {
    if (isDark) {
        document.body.classList.add('dark');
        themeToggle.checked = true;
    }

    if (spendingLimit > 0) limitInput.value = spendingLimit;

    renderTransactions();
    updateTotalBalance();
    initChart();
    updateSortButtons();
    updateLimitBadge();
});


themeToggle.addEventListener('change', () => {
    isDark = themeToggle.checked;
    document.body.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    
    if (spendingChart) {
        spendingChart.destroy();
        spendingChart = null;
    }
    initChart();
});

// ===== SPENDING LIMIT =====
limitInput.addEventListener('input', () => {
    const val = parseFloat(limitInput.value);
    spendingLimit = isNaN(val) || val < 0 ? 0 : val;
    localStorage.setItem('spendingLimit', spendingLimit);
    updateLimitBadge();
    renderTransactions(); 
});

function updateLimitBadge() {
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    if (spendingLimit > 0 && total > spendingLimit) {
        const over = (total - spendingLimit).toFixed(2);
        limitBadge.textContent = `⚠️ Over by $${over}`;
        limitBadge.classList.add('over');
    } else if (spendingLimit > 0) {
        const remaining = (spendingLimit - total).toFixed(2);
        limitBadge.textContent = `✓ $${remaining} left`;
        limitBadge.classList.remove('over');
    } else {
        limitBadge.textContent = 'No limit set';
        limitBadge.classList.remove('over');
    }
}

function setSort(key) {
    if (sortState.key === key) {
        sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
    } else {
        sortState.key = key;
        sortState.dir = key === 'amount' ? 'desc' : 'asc';
    }
    localStorage.setItem('sortState', JSON.stringify(sortState));
    updateSortButtons();
    renderTransactions();
}

function updateSortButtons() {
    document.querySelectorAll('.sort-btn').forEach(btn => {
        const key = btn.dataset.sort;
        const arrow = btn.querySelector('.sort-arrow');
        if (key === sortState.key) {
            btn.classList.add('active');
            arrow.textContent = sortState.dir === 'asc' ? '▲' : '▼';
        } else {
            btn.classList.remove('active');
            arrow.textContent = '↕';
        }
    });
}

function getSortedTransactions() {
    const arr = [...transactions];
    const { key, dir } = sortState;
    arr.sort((a, b) => {
        let valA, valB;
        if (key === 'amount') {
            valA = a.amount; valB = b.amount;
        } else if (key === 'category') {
            valA = a.category.toLowerCase(); valB = b.category.toLowerCase();
        } else { // date (id = timestamp)
            valA = a.id; valB = b.id;
        }
        if (valA < valB) return dir === 'asc' ? -1 : 1;
        if (valA > valB) return dir === 'asc' ? 1 : -1;
        return 0;
    });
    return arr;
}

transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = itemNameInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const category = categorySelect.value;

    if (!name || isNaN(amount) || amount <= 0) {
        alert('Please fill all fields correctly');
        return;
    }

    transactions.push({ id: Date.now(), name, amount, category });
    saveTransactions();
    renderTransactions();
    updateTotalBalance();
    updateChart();
    updateLimitBadge();

    transactionForm.reset();
    itemNameInput.focus();
});


function renderTransactions() {
    const sorted = getSortedTransactions();

    if (sorted.length === 0) {
        transactionsList.innerHTML = `
            <div class="empty-state">
                <p>No transactions yet</p>
                <p>Add your first expense above</p>
            </div>`;
        return;
    }

    transactionsList.innerHTML = sorted.map(t => {
        const isOver = spendingLimit > 0 && t.amount > spendingLimit;
        const overTag = isOver ? `<span class="over-limit-tag">⚠️ Over limit</span>` : '';
        return `
        <div class="transaction-item${isOver ? ' over-limit' : ''}">
            <div class="transaction-icon ${t.category.toLowerCase()}">
                ${categoryIcons[t.category]}
            </div>
            <div class="transaction-details">
                <div class="transaction-name">${escapeHtml(t.name)}${overTag}</div>
                <div class="transaction-amount">$${t.amount.toFixed(2)}</div>
                <div class="transaction-category">${t.category}</div>
            </div>
            <button class="btn-delete" onclick="deleteTransaction(${t.id})" title="Delete">🗑️</button>
        </div>`;
    }).join('');
}

function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    renderTransactions();
    updateTotalBalance();
    updateChart();
    updateLimitBadge();
}

function updateTotalBalance() {
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    totalBalanceEl.textContent = `$${total.toFixed(2)}`;
}
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}
function getChartColors() {
    return isDark
        ? { bg: ['#276749', '#7b341e', '#1a365d'], border: 'rgba(255,255,255,0.05)' }
        : { bg: ['#48bb78', '#ed8936', '#4299e1'], border: 'rgba(255,255,255,0.8)' };
}

function initChart() {
    const ctx = document.getElementById('spendingChart').getContext('2d');
    const colors = getChartColors();

    spendingChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Food', 'Transport', 'Fun'],
            datasets: [{
                data: getCategoryTotals(),
                backgroundColor: colors.bg,
                borderColor: colors.border,
                borderWidth: 2,
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                            return `$${value.toFixed(2)} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}

function getCategoryTotals() {
    return ['Food', 'Transport', 'Fun'].map(cat =>
        transactions.filter(t => t.category === cat).reduce((sum, t) => sum + t.amount, 0)
    );
}

function updateChart() {
    if (spendingChart) {
        spendingChart.data.datasets[0].data = getCategoryTotals();
        spendingChart.update();
    }
}

// ===== SECURITY =====
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}