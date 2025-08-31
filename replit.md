# Overview

CryptoTrade Pro is a demo cryptocurrency trading platform built with Flask. The application provides user authentication and registration functionality with a modern, responsive web interface. It serves as a foundation for a trading platform with user management capabilities, featuring secure password handling, form validation, and a dashboard interface for authenticated users.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Backend Architecture
The application uses Flask as the web framework with SQLAlchemy for database operations. The architecture follows a modular approach with separate files for models, routes, and application configuration. The application is structured around a simple MVC pattern:

- **App Configuration**: Centralized in `app.py` with environment-based configuration for database connections and security settings
- **Database Layer**: SQLAlchemy ORM with declarative base model, supporting both SQLite (development) and PostgreSQL (production via DATABASE_URL)
- **Authentication**: Session-based authentication with secure password hashing using Werkzeug's security utilities
- **Validation**: Server-side and client-side form validation with comprehensive error handling

## Frontend Architecture
The frontend uses a template-based approach with Jinja2 templating:

- **Base Template**: Shared layout with Bootstrap 5 integration and responsive design
- **Component Structure**: Modular templates for login, registration, and dashboard views
- **Styling**: CSS custom properties for theming with a dark cryptocurrency trading aesthetic
- **JavaScript**: Client-side validation and interactive features with modular organization

## Data Model
Single User entity with comprehensive user information:
- Authentication fields (email, username, password hash)
- Profile information (first name, last name)
- Account metadata (creation date, active status)
- Built-in validation methods and security features

## Security Features
- Password strength validation (minimum 8 characters, uppercase, lowercase, numbers)
- Secure password hashing with Werkzeug
- Session-based authentication
- Input validation and sanitization
- CSRF protection through Flask's built-in mechanisms

# External Dependencies

## Core Framework Dependencies
- **Flask**: Web application framework
- **SQLAlchemy**: Database ORM and connection management
- **Werkzeug**: WSGI utilities and security functions

## Frontend Dependencies
- **Bootstrap 5**: CSS framework for responsive design
- **Font Awesome**: Icon library for UI elements
- **Custom CSS/JS**: Application-specific styling and validation

## Database Support
- **SQLite**: Default development database
- **PostgreSQL**: Production database support via DATABASE_URL environment variable
- **Connection Pooling**: Configured for production deployment with connection recycling

## Development Tools
- **ProxyFix**: WSGI middleware for deployment behind reverse proxies
- **Logging**: Built-in Python logging for debugging and monitoring

The application is designed to be easily deployable on cloud platforms with environment variable configuration for database connections and security settings.