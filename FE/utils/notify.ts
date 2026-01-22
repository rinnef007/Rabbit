// Simple notification utility to replace alert()
// This creates a better-looking notification without needing full toast integration

export const notify = {
    success: (message: string) => {
        showNotification(message, 'success');
    },
    error: (message: string) => {
        showNotification(message, 'error');
    },
    warning: (message: string) => {
        showNotification(message, 'warning');
    },
    info: (message: string) => {
        showNotification(message, 'info');
    }
};

type NotificationType = 'success' | 'error' | 'warning' | 'info';

function showNotification(message: string, type: NotificationType) {
    // Remove existing notifications
    const existing = document.getElementById('custom-notification');
    if (existing) existing.remove();

    // Create notification element
    const notification = document.createElement('div');
    notification.id = 'custom-notification';
    notification.className = 'fixed top-4 right-4 z-[9999] animate-slide-in';

    const colors = {
        success: 'bg-green-50 border-green-500 text-green-800',
        error: 'bg-red-50 border-red-500 text-red-800',
        warning: 'bg-yellow-50 border-yellow-500 text-yellow-800',
        info: 'bg-blue-50 border-blue-500 text-blue-800'
    };

    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };

    notification.innerHTML = `
    <div class="${colors[type]} border-l-4 p-4 rounded-lg shadow-lg flex items-start gap-3 min-w-[300px] max-w-md">
      <span class="text-xl font-bold">${icons[type]}</span>
      <p class="flex-1 text-sm font-medium">${message}</p>
      <button onclick="this.parentElement.parentElement.remove()" class="hover:opacity-70 transition-opacity text-lg font-bold">×</button>
    </div>
  `;

    document.body.appendChild(notification);

    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => notification.remove(), 300);
        }
    }, 3000);
}

// Add CSS animation
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = `
    @keyframes slide-in {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    .animate-slide-in {
      animation: slide-in 0.3s ease-out;
      transition: opacity 0.3s, transform 0.3s;
    }
  `;
    document.head.appendChild(style);
}
