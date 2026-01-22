// Custom confirm utility that works properly with React
// Returns a Promise that resolves when user clicks OK or Cancel

export const confirmDialog = (message: string): Promise<boolean> => {
    return new Promise((resolve) => {
        // Remove existing confirm modal
        const existing = document.getElementById('custom-confirm-modal');
        if (existing) existing.remove();

        // Create modal backdrop
        const backdrop = document.createElement('div');
        backdrop.id = 'custom-confirm-modal';
        backdrop.className = 'fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center animate-fade-in';

        // Create modal content
        backdrop.innerHTML = `
      <div class="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 animate-scale-in">
        <h3 class="text-lg font-bold text-slate-800 mb-3">Xác nhận</h3>
        <p class="text-slate-600 mb-6">${message}</p>
        <div class="flex gap-3 justify-end">
          <button id="confirm-cancel" class="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300 transition-colors">
            Hủy
          </button>
          <button id="confirm-ok" class="px-4 py-2 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 transition-colors">
            OK
          </button>
        </div>
      </div>
    `;

        document.body.appendChild(backdrop);

        // Handle button clicks
        const handleResponse = (result: boolean) => {
            backdrop.style.opacity = '0';
            setTimeout(() => backdrop.remove(), 200);
            resolve(result);
        };

        document.getElementById('confirm-ok')?.addEventListener('click', () => handleResponse(true));
        document.getElementById('confirm-cancel')?.addEventListener('click', () => handleResponse(false));
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) handleResponse(false);
        });
    });
};

// Add CSS animations
if (typeof document !== 'undefined' && !document.getElementById('confirm-dialog-styles')) {
    const style = document.createElement('style');
    style.id = 'confirm-dialog-styles';
    style.textContent = `
    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes scale-in {
      from {
        transform: scale(0.9);
        opacity: 0;
      }
      to {
        transform: scale(1);
        opacity: 1;
      }
    }
    .animate-fade-in {
      animation: fade-in 0.2s ease-out;
    }
    .animate-scale-in {
      animation: scale-in 0.2s ease-out;
    }
  `;
    document.head.appendChild(style);
}
