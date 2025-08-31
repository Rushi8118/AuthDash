import re
import json
from datetime import datetime, timedelta
from flask import render_template, request, redirect, url_for, flash, session, jsonify
from app import app, db
from models import User
from werkzeug.security import check_password_hash
from sqlalchemy import func, and_

def validate_email(email):
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_password(password):
    """Validate password strength"""
    if len(password) < 8:
        return False, "Password must be at least 8 characters long"
    if not re.search(r'[A-Z]', password):
        return False, "Password must contain at least one uppercase letter"
    if not re.search(r'[a-z]', password):
        return False, "Password must contain at least one lowercase letter"
    if not re.search(r'\d', password):
        return False, "Password must contain at least one number"
    return True, "Password is valid"

def validate_username(username):
    """Validate username format"""
    if len(username) < 3:
        return False, "Username must be at least 3 characters long"
    if len(username) > 20:
        return False, "Username must be less than 20 characters"
    if not re.match(r'^[a-zA-Z0-9_]+$', username):
        return False, "Username can only contain letters, numbers, and underscores"
    return True, "Username is valid"

@app.route('/')
def index():
    """Home page - redirect to login if not authenticated, dashboard if authenticated"""
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))

@app.route('/register', methods=['GET', 'POST'])
def register():
    """User registration page"""
    if request.method == 'POST':
        # Get form data
        email = request.form.get('email', '').strip().lower()
        username = request.form.get('username', '').strip()
        first_name = request.form.get('first_name', '').strip()
        last_name = request.form.get('last_name', '').strip()
        password = request.form.get('password', '')
        confirm_password = request.form.get('confirm_password', '')
        terms_accepted = request.form.get('terms_accepted')
        
        # Validation
        errors = []
        
        # Required fields
        if not email:
            errors.append("Email is required")
        elif not validate_email(email):
            errors.append("Please enter a valid email address")
            
        if not username:
            errors.append("Username is required")
        else:
            is_valid, message = validate_username(username)
            if not is_valid:
                errors.append(message)
                
        if not first_name:
            errors.append("First name is required")
        if not last_name:
            errors.append("Last name is required")
            
        if not password:
            errors.append("Password is required")
        else:
            is_valid, message = validate_password(password)
            if not is_valid:
                errors.append(message)
                
        if password != confirm_password:
            errors.append("Passwords do not match")
            
        if not terms_accepted:
            errors.append("You must accept the Terms & Conditions")
        
        # Check for existing users
        if User.query.filter_by(email=email).first():
            errors.append("An account with this email already exists")
        if User.query.filter_by(username=username).first():
            errors.append("This username is already taken")
        
        if errors:
            for error in errors:
                flash(error, 'error')
            return render_template('register.html')
        
        # Create new user
        try:
            user = User(
                email=email,
                username=username,
                first_name=first_name,
                last_name=last_name
            )
            user.set_password(password)
            db.session.add(user)
            db.session.commit()
            
            flash('Registration successful! Please log in.', 'success')
            return redirect(url_for('login'))
        except Exception as e:
            db.session.rollback()
            app.logger.error(f"Registration error: {e}")
            flash('An error occurred during registration. Please try again.', 'error')
    
    return render_template('register.html')


@app.route('/dashboard')
def dashboard():
    """User dashboard - requires authentication"""
    if 'user_id' not in session:
        flash('Please log in to access the dashboard', 'error')
        return redirect(url_for('login'))
    
    user = User.query.get(session['user_id'])
    if not user or not user.is_active:
        session.clear()
        flash('User not found or account inactive', 'error')
        return redirect(url_for('login'))
    
    return render_template('dashboard.html', user=user)

@app.route('/logout')
def logout():
    """User logout"""
    session.clear()
    flash('You have been logged out successfully', 'success')
    return redirect(url_for('login'))

@app.errorhandler(404)
def not_found(error):
    """404 error handler"""
    return render_template('login.html'), 404

@app.errorhandler(500)
def internal_error(error):
    """500 error handler"""
    db.session.rollback()
    flash('An internal error occurred. Please try again.', 'error')
    return render_template('login.html'), 500

# Admin functionality
def admin_required(f):
    """Decorator to require admin access"""
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            flash('Please log in to access admin area', 'error')
            return redirect(url_for('admin_login'))
        
        user = User.query.get(session['user_id'])
        if not user or not user.is_admin:
            flash('Admin access required', 'error')
            return redirect(url_for('login'))
        
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function

def get_admin_stats():
    """Get admin dashboard statistics"""
    total_users = User.query.count()
    active_users = User.query.filter_by(is_active=True).count()
    admin_users = User.query.filter_by(is_admin=True).count()
    
    # Users registered today
    today = datetime.utcnow().date()
    new_today = User.query.filter(func.date(User.created_at) == today).count()
    
    # Calculate growth rate (last 7 days vs previous 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    two_weeks_ago = datetime.utcnow() - timedelta(days=14)
    
    last_week = User.query.filter(User.created_at >= week_ago).count()
    prev_week = User.query.filter(and_(User.created_at >= two_weeks_ago, User.created_at < week_ago)).count()
    
    growth_rate = 0
    if prev_week > 0:
        growth_rate = round(((last_week - prev_week) / prev_week) * 100, 1)
    
    return {
        'total_users': total_users,
        'active_users': active_users,
        'admin_users': admin_users,
        'new_today': new_today,
        'growth_rate': growth_rate
    }

def get_growth_data():
    """Get user growth data for chart"""
    # Get data for last 7 days
    labels = []
    data = []
    
    for i in range(6, -1, -1):
        date = datetime.utcnow().date() - timedelta(days=i)
        count = User.query.filter(func.date(User.created_at) == date).count()
        labels.append(date.strftime('%m/%d'))
        data.append(count)
    
    return labels, data

@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    """Admin login page"""
    if request.method == 'POST':
        admin_email = request.form.get('admin_email', '').strip().lower()
        password = request.form.get('password', '')
        
        if not admin_email or not password:
            flash('Please enter both email and password', 'error')
            return render_template('admin_login.html')
        
        # Find admin user by email
        user = User.query.filter_by(email=admin_email, is_admin=True).first()
        
        if user and user.check_password(password):
            if user.is_active:
                session['user_id'] = user.id
                session['username'] = user.username
                session['is_admin'] = True
                flash(f'Welcome back, Admin {user.first_name}!', 'success')
                return redirect(url_for('admin_dashboard'))
            else:
                flash('Your admin account has been deactivated.', 'error')
        else:
            flash('Invalid admin email or password', 'error')
    
    return render_template('admin_login.html')

@app.route('/admin/dashboard')
@admin_required
def admin_dashboard():
    """Admin dashboard"""
    stats = get_admin_stats()
    recent_users = User.query.order_by(User.created_at.desc()).limit(5).all()
    
    # Get growth data for chart
    growth_labels, growth_data = get_growth_data()
    
    # Calculate uptime (simplified)
    uptime = "99.9% (Demo)"
    
    return render_template('admin_dashboard.html', 
                         user=User.query.get(session['user_id']),
                         stats=stats,
                         recent_users=recent_users,
                         growth_labels=json.dumps(growth_labels),
                         growth_data=json.dumps(growth_data),
                         uptime=uptime)

@app.route('/admin/users')
@admin_required
def admin_users():
    """Admin user management page"""
    users = User.query.order_by(User.created_at.desc()).all()
    return render_template('admin_users.html', users=users)

@app.route('/admin/user/<int:user_id>/details')
@admin_required
def admin_user_details(user_id):
    """Get user details for modal"""
    user = User.query.get_or_404(user_id)
    return jsonify({
        'success': True,
        'user': {
            'id': user.id,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'email': user.email,
            'username': user.username,
            'created_at': user.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'is_active': user.is_active,
            'is_admin': user.is_admin
        }
    })

@app.route('/admin/user/<int:user_id>/toggle', methods=['POST'])
@admin_required
def admin_toggle_user(user_id):
    """Toggle user active status"""
    user = User.query.get_or_404(user_id)
    data = request.get_json()
    
    # Prevent deactivating yourself
    if user.id == session['user_id']:
        return jsonify({'success': False, 'message': 'Cannot deactivate your own account'})
    
    try:
        user.is_active = data.get('status', True)
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error toggling user status: {e}")
        return jsonify({'success': False, 'message': 'Database error'})

@app.route('/admin/user/<int:user_id>/delete', methods=['DELETE'])
@admin_required
def admin_delete_user(user_id):
    """Delete user account"""
    user = User.query.get_or_404(user_id)
    
    # Prevent deleting yourself or other admins
    if user.id == session['user_id']:
        return jsonify({'success': False, 'message': 'Cannot delete your own account'})
    
    if user.is_admin:
        return jsonify({'success': False, 'message': 'Cannot delete admin accounts'})
    
    try:
        db.session.delete(user)
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error deleting user: {e}")
        return jsonify({'success': False, 'message': 'Database error'})

@app.route('/admin/users/bulk', methods=['POST'])
@admin_required
def admin_bulk_users():
    """Bulk user operations"""
    data = request.get_json()
    action = data.get('action')
    user_ids = data.get('user_ids', [])
    
    if not user_ids:
        return jsonify({'success': False, 'message': 'No users selected'})
    
    try:
        users = User.query.filter(User.id.in_(user_ids)).all()
        
        for user in users:
            # Skip current admin
            if user.id == session['user_id']:
                continue
                
            if action == 'activate':
                user.is_active = True
            elif action == 'deactivate':
                user.is_active = False
            elif action == 'delete' and not user.is_admin:
                db.session.delete(user)
        
        db.session.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error in bulk operation: {e}")
        return jsonify({'success': False, 'message': 'Database error'})

@app.route('/admin/export/users')
@admin_required
def admin_export_users():
    """Export users to CSV"""
    from flask import make_response
    import csv
    from io import StringIO
    
    output = StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow(['ID', 'First Name', 'Last Name', 'Email', 'Username', 'Created', 'Status', 'Role'])
    
    # Write user data
    users = User.query.order_by(User.created_at.desc()).all()
    for user in users:
        writer.writerow([
            user.id,
            user.first_name,
            user.last_name,
            user.email,
            user.username,
            user.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'Active' if user.is_active else 'Inactive',
            'Admin' if user.is_admin else 'User'
        ])
    
    response = make_response(output.getvalue())
    response.headers['Content-Type'] = 'text/csv'
    response.headers['Content-Disposition'] = f'attachment; filename=users_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
    
    return response

@app.route('/admin/create-admin', methods=['POST'])
@admin_required
def admin_create_admin():
    """Create new admin user"""
    data = request.get_json()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    
    if not email or not password:
        return jsonify({'success': False, 'message': 'Email and password required'})
    
    if not validate_email(email):
        return jsonify({'success': False, 'message': 'Invalid email format'})
    
    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email already exists'})
    
    is_valid, message = validate_password(password)
    if not is_valid:
        return jsonify({'success': False, 'message': message})
    
    try:
        # Create admin user with default values
        admin_user = User(
            email=email,
            username=f"admin_{email.split('@')[0]}",
            first_name="Admin",
            last_name="User",
            is_admin=True
        )
        admin_user.set_password(password)
        
        db.session.add(admin_user)
        db.session.commit()
        
        return jsonify({'success': True})
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"Error creating admin user: {e}")
        return jsonify({'success': False, 'message': 'Database error'})

# Update main login to redirect admins
@app.route('/login', methods=['GET', 'POST'])
def login():
    """User login page"""
    if request.method == 'POST':
        username_or_email = request.form.get('username_or_email', '').strip()
        password = request.form.get('password', '')
        
        if not username_or_email or not password:
            flash('Please enter both username/email and password', 'error')
            return render_template('login.html')
        
        # Try to find user by email or username
        user = User.query.filter(
            (User.email == username_or_email.lower()) | 
            (User.username == username_or_email)
        ).first()
        
        if user and user.check_password(password):
            if user.is_active:
                session['user_id'] = user.id
                session['username'] = user.username
                session['is_admin'] = user.is_admin
                
                # Redirect admins to admin dashboard
                if user.is_admin:
                    flash(f'Welcome back, Admin {user.first_name}!', 'success')
                    return redirect(url_for('admin_dashboard'))
                else:
                    flash(f'Welcome back, {user.first_name}!', 'success')
                    return redirect(url_for('dashboard'))
            else:
                flash('Your account has been deactivated. Please contact support.', 'error')
        else:
            flash('Invalid username/email or password', 'error')
    
    return render_template('login.html')
