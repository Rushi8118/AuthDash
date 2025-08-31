// Main JavaScript functionality for CryptoTrade Pro
// This file handles general application behavior and dashboard interactions

(function() {
    'use strict';

    // Application namespace
    window.CryptoTradePro = window.CryptoTradePro || {};

    // Utility functions
    const Utils = {
        // Format currency values
        formatCurrency: function(amount, currency = 'USD') {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: currency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(amount);
        },

        // Format percentage values
        formatPercentage: function(value, decimals = 2) {
            return (value * 100).toFixed(decimals) + '%';
        },

        // Format large numbers
        formatNumber: function(num) {
            if (num >= 1000000) {
                return (num / 1000000).toFixed(1) + 'M';
            } else if (num >= 1000) {
                return (num / 1000).toFixed(1) + 'K';
            }
            return num.toString();
        },

        // Debounce function for performance
        debounce: function(func, wait, immediate) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    timeout = null;
                    if (!immediate) func(...args);
                };
                const callNow = immediate && !timeout;
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
                if (callNow) func(...args);
            };
        },

        // Show notification
        showNotification: function(message, type = 'info', duration = 5000) {
            const notification = document.createElement('div');
            notification.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
            notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
            notification.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            
            document.body.appendChild(notification);

            // Auto remove after duration
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, duration);
        }
    };

    // Dashboard functionality
    const Dashboard = {
        init: function() {
            this.setupEventListeners();
            this.initializeComponents();
            this.startPeriodicUpdates();
        },

        setupEventListeners: function() {
            // Handle quick action buttons
            const quickActionButtons = document.querySelectorAll('.dashboard-card button[disabled]');
            quickActionButtons.forEach(button => {
                button.addEventListener('click', function(e) {
                    e.preventDefault();
                    Utils.showNotification(
                        'This feature is not yet available. Trading functionality will be enabled in future updates.',
                        'info'
                    );
                });
            });

            // Handle logout with confirmation
            const logoutButton = document.querySelector('a[href*="logout"]');
            if (logoutButton) {
                logoutButton.addEventListener('click', function(e) {
                    if (!confirm('Are you sure you want to logout?')) {
                        e.preventDefault();
                    }
                });
            }

            // Handle card hover effects
            const dashboardCards = document.querySelectorAll('.dashboard-card');
            dashboardCards.forEach(card => {
                card.addEventListener('mouseenter', function() {
                    this.style.transform = 'translateY(-4px)';
                    this.style.transition = 'transform 0.3s ease';
                });

                card.addEventListener('mouseleave', function() {
                    this.style.transform = 'translateY(0)';
                });
            });
        },

        initializeComponents: function() {
            // Initialize tooltips if Bootstrap is available
            if (typeof bootstrap !== 'undefined') {
                const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
                tooltipTriggerList.map(function (tooltipTriggerEl) {
                    return new bootstrap.Tooltip(tooltipTriggerEl);
                });
            }

            // Add loading states to buttons
            this.enhanceButtons();

            // Initialize dashboard animations
            this.animateCounters();
        },

        enhanceButtons: function() {
            const buttons = document.querySelectorAll('.btn:not([data-enhanced])');
            buttons.forEach(button => {
                button.setAttribute('data-enhanced', 'true');
                
                // Add click ripple effect
                button.addEventListener('click', function(e) {
                    if (this.disabled) return;
                    
                    const ripple = document.createElement('span');
                    const rect = this.getBoundingClientRect();
                    const size = Math.max(rect.width, rect.height);
                    const x = e.clientX - rect.left - size / 2;
                    const y = e.clientY - rect.top - size / 2;
                    
                    ripple.style.cssText = `
                        position: absolute;
                        border-radius: 50%;
                        background: rgba(255, 255, 255, 0.3);
                        transform: scale(0);
                        animation: ripple 0.6s linear;
                        left: ${x}px;
                        top: ${y}px;
                        width: ${size}px;
                        height: ${size}px;
                        pointer-events: none;
                    `;
                    
                    this.style.position = 'relative';
                    this.style.overflow = 'hidden';
                    this.appendChild(ripple);
                    
                    setTimeout(() => {
                        if (ripple.parentNode) {
                            ripple.remove();
                        }
                    }, 600);
                });
            });
        },

        animateCounters: function() {
            const counters = document.querySelectorAll('.summary-item .value');
            const observerOptions = {
                threshold: 0.5,
                rootMargin: '0px 0px -50px 0px'
            };

            const counterObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const counter = entry.target;
                        const text = counter.textContent;
                        const numberMatch = text.match(/[\d,]+\.?\d*/);
                        
                        if (numberMatch) {
                            const finalNumber = parseFloat(numberMatch[0].replace(/,/g, ''));
                            this.animateNumber(counter, 0, finalNumber, text);
                        }
                        
                        counterObserver.unobserve(counter);
                    }
                });
            }, observerOptions);

            counters.forEach(counter => {
                counterObserver.observe(counter);
            });
        },

        animateNumber: function(element, start, end, originalText) {
            const duration = 1500;
            const startTime = performance.now();
            const prefix = originalText.split(/[\d,]/)[0];
            const suffix = originalText.split(/[\d,]/).pop();

            const updateNumber = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const easedProgress = this.easeOutQuart(progress);
                const current = start + (end - start) * easedProgress;
                
                let formattedNumber;
                if (originalText.includes('$')) {
                    formattedNumber = Utils.formatCurrency(current);
                } else if (originalText.includes('%')) {
                    formattedNumber = current.toFixed(2) + '%';
                } else {
                    formattedNumber = Math.floor(current).toLocaleString();
                }
                
                element.textContent = formattedNumber;
                
                if (progress < 1) {
                    requestAnimationFrame(updateNumber);
                }
            };

            requestAnimationFrame(updateNumber);
        },

        easeOutQuart: function(t) {
            return 1 - (--t) * t * t * t;
        },

        startPeriodicUpdates: function() {
            // Simulate real-time updates for demo purposes
            setInterval(() => {
                this.updateTimestamps();
            }, 60000); // Update every minute
        },

        updateTimestamps: function() {
            const timestamps = document.querySelectorAll('[data-timestamp]');
            timestamps.forEach(element => {
                const timestamp = new Date(element.getAttribute('data-timestamp'));
                const now = new Date();
                const diff = now - timestamp;
                
                element.textContent = this.formatTimeAgo(diff);
            });
        },

        formatTimeAgo: function(milliseconds) {
            const seconds = Math.floor(milliseconds / 1000);
            const minutes = Math.floor(seconds / 60);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);

            if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
            if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
            if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
            return 'Just now';
        }
    };

    // Performance monitoring
    const Performance = {
        init: function() {
            this.monitorPageLoad();
            this.monitorUserInteractions();
        },

        monitorPageLoad: function() {
            window.addEventListener('load', () => {
                const loadTime = performance.now();
                console.log(`Page loaded in ${loadTime.toFixed(2)}ms`);
                
                // Report slow page loads
                if (loadTime > 3000) {
                    console.warn('Slow page load detected:', loadTime);
                }
            });
        },

        monitorUserInteractions: function() {
            // Track form submissions
            document.addEventListener('submit', (e) => {
                const form = e.target;
                const startTime = performance.now();
                
                // Log form submission time
                form.addEventListener('load', () => {
                    const submitTime = performance.now() - startTime;
                    console.log(`Form submitted in ${submitTime.toFixed(2)}ms`);
                });
            });
        }
    };

    // Security enhancements
    const Security = {
        init: function() {
            this.preventXSS();
            this.setupCSRFProtection();
            this.monitorSuspiciousActivity();
        },

        preventXSS: function() {
            // Sanitize any dynamic content
            const dynamicElements = document.querySelectorAll('[data-dynamic]');
            dynamicElements.forEach(element => {
                const content = element.textContent;
                element.textContent = this.sanitizeHTML(content);
            });
        },

        sanitizeHTML: function(str) {
            const temp = document.createElement('div');
            temp.textContent = str;
            return temp.innerHTML;
        },

        setupCSRFProtection: function() {
            // Add CSRF tokens to forms if available
            const forms = document.querySelectorAll('form');
            const csrfToken = document.querySelector('meta[name="csrf-token"]');
            
            if (csrfToken) {
                forms.forEach(form => {
                    if (!form.querySelector('input[name="csrf_token"]')) {
                        const csrfInput = document.createElement('input');
                        csrfInput.type = 'hidden';
                        csrfInput.name = 'csrf_token';
                        csrfInput.value = csrfToken.content;
                        form.appendChild(csrfInput);
                    }
                });
            }
        },

        monitorSuspiciousActivity: function() {
            let clickCount = 0;
            let clickStartTime = Date.now();

            document.addEventListener('click', () => {
                clickCount++;
                const now = Date.now();
                
                // Reset counter every 10 seconds
                if (now - clickStartTime > 10000) {
                    clickCount = 1;
                    clickStartTime = now;
                }
                
                // Warn about suspicious rapid clicking
                if (clickCount > 50) {
                    console.warn('Suspicious rapid clicking detected');
                    clickCount = 0;
                }
            });
        }
    };

    // Accessibility enhancements
    const Accessibility = {
        init: function() {
            this.enhanceKeyboardNavigation();
            this.addARIALabels();
            this.setupScreenReaderSupport();
        },

        enhanceKeyboardNavigation: function() {
            // Add keyboard navigation for custom elements
            const interactiveElements = document.querySelectorAll('.dashboard-card, .btn-gradient');
            
            interactiveElements.forEach(element => {
                if (!element.hasAttribute('tabindex')) {
                    element.setAttribute('tabindex', '0');
                }
                
                element.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        element.click();
                    }
                });
            });
        },

        addARIALabels: function() {
            // Add ARIA labels to elements missing them
            const passwordToggles = document.querySelectorAll('.password-toggle');
            passwordToggles.forEach(toggle => {
                toggle.setAttribute('aria-label', 'Toggle password visibility');
            });

            const brandTitle = document.querySelector('.brand-title');
            if (brandTitle) {
                brandTitle.setAttribute('role', 'banner');
            }
        },

        setupScreenReaderSupport: function() {
            // Announce dynamic content changes
            const announcer = document.createElement('div');
            announcer.setAttribute('aria-live', 'polite');
            announcer.setAttribute('aria-atomic', 'true');
            announcer.style.cssText = 'position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden;';
            document.body.appendChild(announcer);

            // Store reference for global use
            window.CryptoTradePro.announcer = announcer;
        }
    };

    // CSS Animation utilities
    const Animations = {
        fadeIn: function(element, duration = 300) {
            element.style.opacity = '0';
            element.style.transition = `opacity ${duration}ms ease`;
            
            requestAnimationFrame(() => {
                element.style.opacity = '1';
            });
        },

        slideDown: function(element, duration = 300) {
            element.style.height = '0';
            element.style.overflow = 'hidden';
            element.style.transition = `height ${duration}ms ease`;
            
            const height = element.scrollHeight;
            requestAnimationFrame(() => {
                element.style.height = height + 'px';
                
                setTimeout(() => {
                    element.style.height = '';
                    element.style.overflow = '';
                }, duration);
            });
        }
    };

    // Add ripple animation keyframes
    const style = document.createElement('style');
    style.textContent = `
        @keyframes ripple {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
        
        .loading-skeleton {
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: loading 1.5s infinite;
        }
        
        @keyframes loading {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
        }
    `;
    document.head.appendChild(style);

    // Expose utilities to global scope
    window.CryptoTradePro.Utils = Utils;
    window.CryptoTradePro.Dashboard = Dashboard;
    window.CryptoTradePro.Performance = Performance;
    window.CryptoTradePro.Security = Security;
    window.CryptoTradePro.Accessibility = Accessibility;
    window.CryptoTradePro.Animations = Animations;

    // Initialize application when DOM is ready
    document.addEventListener('DOMContentLoaded', function() {
        // Initialize all modules
        Performance.init();
        Security.init();
        Accessibility.init();
        
        // Initialize dashboard if on dashboard page
        if (document.querySelector('.dashboard-container')) {
            Dashboard.init();
        }

        // Add global error handling
        window.addEventListener('error', function(e) {
            console.error('Application error:', e.error);
            Utils.showNotification('An unexpected error occurred. Please refresh the page.', 'error');
        });

        // Add unhandled promise rejection handling
        window.addEventListener('unhandledrejection', function(e) {
            console.error('Unhandled promise rejection:', e.reason);
            Utils.showNotification('A network error occurred. Please try again.', 'error');
        });

        console.log('CryptoTrade Pro application initialized successfully');
    });

})();
