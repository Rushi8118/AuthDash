// Form validation utility functions
const ValidationUtils = {
    // Email validation
    validateEmail: function(email) {
        const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return pattern.test(email);
    },

    // Password validation
    validatePassword: function(password) {
        const minLength = password.length >= 8;
        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        const hasNumber = /\d/.test(password);
        
        return {
            isValid: minLength && hasUpper && hasLower && hasNumber,
            errors: {
                minLength: !minLength ? 'Password must be at least 8 characters long' : null,
                hasUpper: !hasUpper ? 'Password must contain at least one uppercase letter' : null,
                hasLower: !hasLower ? 'Password must contain at least one lowercase letter' : null,
                hasNumber: !hasNumber ? 'Password must contain at least one number' : null
            }
        };
    },

    // Username validation
    validateUsername: function(username) {
        if (username.length < 3) {
            return { isValid: false, message: 'Username must be at least 3 characters long' };
        }
        if (username.length > 20) {
            return { isValid: false, message: 'Username must be less than 20 characters' };
        }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            return { isValid: false, message: 'Username can only contain letters, numbers, and underscores' };
        }
        return { isValid: true, message: '' };
    },

    // Name validation
    validateName: function(name) {
        if (!name || name.trim().length === 0) {
            return { isValid: false, message: 'This field is required' };
        }
        if (name.trim().length < 2) {
            return { isValid: false, message: 'Name must be at least 2 characters long' };
        }
        if (!/^[a-zA-Z\s'-]+$/.test(name.trim())) {
            return { isValid: false, message: 'Name can only contain letters, spaces, hyphens, and apostrophes' };
        }
        return { isValid: true, message: '' };
    }
};

// Form field validation
function validateField(field) {
    const fieldName = field.name;
    const fieldValue = field.value.trim();
    let isValid = true;
    let errorMessage = '';

    // Remove existing validation classes
    field.classList.remove('is-valid', 'is-invalid');
    
    // Get feedback element
    const feedbackElement = field.parentNode.querySelector('.invalid-feedback') || 
                          field.parentNode.querySelector('.valid-feedback');

    switch (fieldName) {
        case 'email':
            if (!fieldValue) {
                isValid = false;
                errorMessage = 'Email is required';
            } else if (!ValidationUtils.validateEmail(fieldValue)) {
                isValid = false;
                errorMessage = 'Please enter a valid email address';
            }
            break;

        case 'username':
            if (!fieldValue) {
                isValid = false;
                errorMessage = 'Username is required';
            } else {
                const validation = ValidationUtils.validateUsername(fieldValue);
                if (!validation.isValid) {
                    isValid = false;
                    errorMessage = validation.message;
                }
            }
            break;

        case 'first_name':
        case 'last_name':
            const nameValidation = ValidationUtils.validateName(fieldValue);
            if (!nameValidation.isValid) {
                isValid = false;
                errorMessage = nameValidation.message;
            }
            break;

        case 'password':
            if (!fieldValue) {
                isValid = false;
                errorMessage = 'Password is required';
            } else {
                const validation = ValidationUtils.validatePassword(fieldValue);
                if (!validation.isValid) {
                    isValid = false;
                    const errors = Object.values(validation.errors).filter(error => error !== null);
                    errorMessage = errors[0]; // Show first error
                }
            }
            break;

        case 'confirm_password':
            const passwordField = document.querySelector('input[name="password"]');
            if (!fieldValue) {
                isValid = false;
                errorMessage = 'Password confirmation is required';
            } else if (passwordField && fieldValue !== passwordField.value) {
                isValid = false;
                errorMessage = 'Passwords do not match';
            }
            break;

        case 'username_or_email':
            if (!fieldValue) {
                isValid = false;
                errorMessage = 'Username or email is required';
            }
            break;

        case 'terms_accepted':
            if (!field.checked) {
                isValid = false;
                errorMessage = 'You must accept the Terms & Conditions';
            }
            break;

        default:
            // Generic required field validation
            if (field.hasAttribute('required') && !fieldValue) {
                isValid = false;
                errorMessage = 'This field is required';
            }
    }

    // Apply validation styling
    if (isValid) {
        field.classList.add('is-valid');
        if (feedbackElement) {
            feedbackElement.textContent = '';
            feedbackElement.style.display = 'none';
        }
    } else {
        field.classList.add('is-invalid');
        if (feedbackElement) {
            feedbackElement.textContent = errorMessage;
            feedbackElement.style.display = 'block';
        }
    }

    return isValid;
}

// Real-time validation setup
function setupRealTimeValidation(form) {
    const fields = form.querySelectorAll('input[required], input[name="confirm_password"]');
    
    fields.forEach(field => {
        // Validate on blur (when user leaves field)
        field.addEventListener('blur', function() {
            validateField(this);
        });

        // Validate on input for password confirmation
        if (field.name === 'confirm_password') {
            field.addEventListener('input', function() {
                if (this.value.length > 0) {
                    validateField(this);
                }
            });
        }

        // Re-validate password confirmation when password changes
        if (field.name === 'password') {
            field.addEventListener('input', function() {
                const confirmField = form.querySelector('input[name="confirm_password"]');
                if (confirmField && confirmField.value.length > 0) {
                    validateField(confirmField);
                }
            });
        }
    });
}

// Form submission validation
function validateForm(form) {
    const fields = form.querySelectorAll('input[required], input[name="confirm_password"]');
    let isFormValid = true;

    fields.forEach(field => {
        const fieldValid = validateField(field);
        if (!fieldValid) {
            isFormValid = false;
        }
    });

    return isFormValid;
}

// Password visibility toggle
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const icon = document.getElementById(fieldId + '-icon');
    
    if (field.type === 'password') {
        field.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        field.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// Initialize form validation
function initializeValidation(formId) {
    const form = document.getElementById(formId);
    if (!form) return;

    // Setup real-time validation
    setupRealTimeValidation(form);

    // Handle form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const isValid = validateForm(form);
        
        if (isValid) {
            // Show loading state
            const submitButton = form.querySelector('button[type="submit"]');
            const originalText = submitButton.textContent;
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            
            // Submit the form
            setTimeout(() => {
                form.submit();
            }, 500);
        } else {
            // Focus on first invalid field
            const firstInvalidField = form.querySelector('.is-invalid');
            if (firstInvalidField) {
                firstInvalidField.focus();
                firstInvalidField.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    });

    // Add fade-in animation
    form.classList.add('fade-in');
}

// Password strength indicator (optional enhancement)
function createPasswordStrengthIndicator(passwordField) {
    const indicator = document.createElement('div');
    indicator.className = 'password-strength-indicator mt-2';
    indicator.innerHTML = `
        <div class="progress" style="height: 4px;">
            <div class="progress-bar" role="progressbar" style="width: 0%"></div>
        </div>
        <small class="password-strength-text text-muted"></small>
    `;
    
    passwordField.parentNode.appendChild(indicator);
    
    passwordField.addEventListener('input', function() {
        const password = this.value;
        const progressBar = indicator.querySelector('.progress-bar');
        const strengthText = indicator.querySelector('.password-strength-text');
        
        if (password.length === 0) {
            progressBar.style.width = '0%';
            progressBar.className = 'progress-bar';
            strengthText.textContent = '';
            return;
        }
        
        const validation = ValidationUtils.validatePassword(password);
        const errors = Object.values(validation.errors).filter(error => error !== null);
        const strength = 4 - errors.length;
        
        let strengthPercent, strengthClass, strengthLabel;
        
        switch (strength) {
            case 1:
                strengthPercent = 25;
                strengthClass = 'bg-danger';
                strengthLabel = 'Weak';
                break;
            case 2:
                strengthPercent = 50;
                strengthClass = 'bg-warning';
                strengthLabel = 'Fair';
                break;
            case 3:
                strengthPercent = 75;
                strengthClass = 'bg-info';
                strengthLabel = 'Good';
                break;
            case 4:
                strengthPercent = 100;
                strengthClass = 'bg-success';
                strengthLabel = 'Strong';
                break;
            default:
                strengthPercent = 10;
                strengthClass = 'bg-danger';
                strengthLabel = 'Very Weak';
        }
        
        progressBar.style.width = strengthPercent + '%';
        progressBar.className = 'progress-bar ' + strengthClass;
        strengthText.textContent = strengthLabel;
    });
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Auto-dismiss alerts after 5 seconds
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            if (alert && alert.parentNode) {
                alert.style.transition = 'opacity 0.5s ease';
                alert.style.opacity = '0';
                setTimeout(() => {
                    alert.remove();
                }, 500);
            }
        }, 5000);
    });

    // Add password strength indicators to registration form
    const passwordField = document.querySelector('input[name="password"]');
    if (passwordField && document.getElementById('registerForm')) {
        createPasswordStrengthIndicator(passwordField);
    }
});

// Utility function for smooth scrolling
function smoothScrollTo(element) {
    element.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
    });
}

// Export functions for global use
window.togglePassword = togglePassword;
window.initializeValidation = initializeValidation;
window.ValidationUtils = ValidationUtils;
